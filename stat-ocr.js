'use strict'

// 「武具装備」の白い数値専用。各文字を9列×12行に正規化したときの
// 各セルの白い面積（0〜9）。0〜9と範囲記号だけを照合する。
const StatOCR = (() => {
  const templates = [
    '004798410059867961396101693691000186870000078970000069970000069880000078692000186396101693069878961004898510', // 0
    '011368976468999999788889999122137999000026999000026999000026999000026999000026999000026999000026999000015987', // 1
    '015898620289878982685101696230000398000000596000005992000179830003896200048841000498200000999777776699999997', // 2
    '026897510388767971573000594000000295000013693001699971000467982000000287100000079761000397698657983138998620', // 3
    '000017820000079940000398940002873840016822940049402940286002940793114951998888987355557985000003940000001820', // 4
    '169999992298666661493000000582111000597787620699768983251000497000000089000000189551001596798778971157998510', // 5
    '003698640059877882388300241692000000883576510999988972996201596981000088881000088496101595169878971015898610', // 6
    '689999985996666899971000596960001882640004950000008920000059600000188200000496000001881000004940000004810000', // 7
    '015898510179767971494000494692000286496212694179999981398767893782000288960000079882000288398756883037898720', // 8
    '025897410289778961695001794971000187960000189883001699389768999036676598000010396142003892498889940048997300', // 9
    '059600001159600001289920005498961018685882029771695158850397488830189796820059994400017982000004951000003950', // ~
  ].map(s => Uint8Array.from(s, Number))

  function identify(mask, width, box) {
    const shape = new Uint8Array(9 * 12)
    for (let j = 0; j < 36; j++) {
      const y = box.y + Math.floor((j + .5) * box.h / 36)
      for (let i = 0; i < 27; i++) {
        const x = box.x + Math.floor((i + .5) * box.w / 27)
        shape[Math.floor(j / 3) * 9 + Math.floor(i / 3)] += mask[y * width + x]
      }
    }
    const aspect = box.w / box.h
    let best = Infinity, second = Infinity, char = '?'
    templates.forEach((ref, digit) => {
      if (digit === 10 ? aspect < 1.5 : digit === 1 ? aspect > .6 : aspect < .48 || aspect > 1.3) return
      let diff = 0
      for (let i = 0; i < shape.length; i++) diff += (shape[i] - ref[i]) ** 2
      if (diff < best) {
        second = best
        best = diff
        char = '0123456789~'[digit]
      } else second = Math.min(second, diff)
    })
    return best / shape.length < 15 && (second - best) / shape.length > .9 ? char : '?'
  }

  // 縁取りの内側の白を8近傍でまとめる。画像の左右端はつながない。
  function characters({data, width, height}) {
    const mask = new Uint8Array(width * height)
    for (let i = 0; i < mask.length; i++) {
      const p = i * 4
      mask[i] = data[p+3] > 128 && Math.min(data[p], data[p+1], data[p+2]) >= 160
    }
    const todo = mask.slice(), stack = [], chars = []
    for (let start = 0; start < todo.length; start++) {
      if (!todo[start]) continue
      const top = Math.floor(start / width)
      let left = width, right = 0, bottom = top, count = 0
      stack.push(start)
      todo[start] = 0
      while (stack.length) {
        const pixel = stack.pop(), x = pixel % width, y = Math.floor(pixel / width)
        left = Math.min(left, x)
        right = Math.max(right, x)
        bottom = Math.max(bottom, y)
        count++
        for (let row = pixel-width; row <= pixel+width; row += width) {
          for (let n = row - (x > 0 ? 1 : 0); n <= row + (x < width-1 ? 1 : 0); n++) {
            if (todo[n]) {
              todo[n] = 0
              stack.push(n)
            }
          }
        }
      }
      const w = right-left+1, h = bottom-top+1
      if (count < 7 || h < 3 || w < 2 || h > height / 10 || w > height / 8) continue
      const box = {x:left, y:top, w, h}
      box.char = identify(mask, width, box)
      if (box.char === '~' || h >= 8) chars.push(box)
      if (chars.length > 2000) return [] // 写真などの大量の候補は列探索に渡さない。
    }
    return chars
  }

  // 桁が違っても末尾の文字の中心は同じ列に並ぶ。
  function numbers(chars) {
    const groups = []
    for (const c of chars.sort((a,b) => a.x - b.x)) {
      const cy = c.y + c.h / 2
      const group = groups.find(g => Math.abs(g.cy - cy) < g.h * .24 &&
        c.x >= g.end && c.x - g.end < g.h * .8 &&
        (c.char === '~' || Math.abs(g.h - c.h) < g.h * .3))
      const last = {end:c.x + c.w, cx:c.x + c.w / 2}
      if (group) Object.assign(group, last, {text:group.text + c.char})
      else if (c.char !== '~') groups.push({...last, x:c.x, cy, h:c.h, text:c.char})
    }
    return groups.filter(g => /\d/.test(g.text))
  }

  // 上段は4行＋少し間隔を空けて3行、詳細ステータスは等間隔の6行。
  // 2列の配置から行を決め、端末ごとの余白や拡大率の差を吸収する。
  function columns(groups, positions) {
    const matches = []
    for (const first of groups) {
      const col = groups.filter(g => Math.abs(g.cx-first.cx) < .4*first.h &&
        Math.abs(g.h-first.h) < first.h*.3)
      for (const last of col) {
        const step = (last.cy-first.cy) / positions.at(-1)
        if (step < 1.85*first.h || step > 2.7*first.h) continue
        const rows = positions.map(i => col.find(g => Math.abs(g.cy-first.cy-i*step) < step*.15))
        if (rows.filter(Boolean).length >= positions.length-1) matches.push({rows, first, step})
      }
    }
    for (const left of matches) {
      const right = matches.find(col => col.first.cx - left.first.cx > 5*left.step &&
        Math.abs(col.first.cy - left.first.cy) < .15*left.step && Math.abs(col.step-left.step) < .05*left.step)
      if (right) return [left.rows, right.rows]
    }
    return [[], []]
  }

  function read(image) {
    const groups = numbers(characters(image))
    const [basic, other] = columns(groups, [0,1,2,3,4.25,5.25,6.25])
    if (!basic.length) return {}
    const [detail, speeds] = columns(groups.filter(g => g.cy > basic.at(-1).cy), [0,1,2,3,4,5])
    const results = {}
    function take(key, row, range = false) {
      if (!row || !(range ? /^\d{1,5}~\d{1,5}$/ : /^\d{1,8}$/).test(row.text)) return
      const value = Math.max(...row.text.split('~').map(Number))
      if ((range || key === 'cooldownSpeed') && value === 0) return
      if (key === 'castSpeed' && value <= 50) return
      results[key] = {value, row}
    }
    take('attack',basic[1])
    take('magicAttack',basic[2])
    take('intellect',other[5])
    take('attackSpeed',other[2])
    // ほかのタブの数値を詳細ステータスと取り違えない。
    if (detail[2]?.text.includes('~') || detail[4]?.text.includes('~')) {
      take('physicalCrit',detail[2],true)
      take('magicCrit',detail[4],true)
      take('castSpeed',speeds[0])
      take('cooldownSpeed',detail[5])
    }
    return results
  }
  return { read }
})()
if (typeof module !== 'undefined') module.exports = StatOCR
