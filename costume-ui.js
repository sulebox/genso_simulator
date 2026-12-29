'use strict'

function costumeSummary(report) {
  if (!tree.costumes.length) return ''
  return `<button class="costume-link" data-costume-open>${icon('jewel')} オシャレ ${tree.costumes.length}種
    <span>${report.baseDps.toFixed(1)} → <b>${report.combinedDps.toFixed(1)}</b></span>
    <strong>${difference(report.combinedDps, report.baseDps)} DPS</strong>${icon('right')}</button>`
}

function costumeDamage(n, d) {
  const {normal, critical, missing} = tree.damage(d)
  const damage = missing ? `職業画面で${missing.join('・')}を入力すると与ダメージを表示します。` :
    `通常時 <b>${damageText(normal)}</b>　クリ時期待値 <b>${damageText(critical)}</b>`
  return `${n.delayed ? `<p>${n.tick}秒ごとに威力${n.delayed/n.delayedHits}の継続魔法ダメージが${n.delayedHits}回。与ダメージには全段を含みます。</p>` : ''}
    <p>基本詠唱 ${n.cast}秒 ／ 再使用 ${n.cooldown}秒　単体DPS ${SkillTree.perSecond(d).toFixed(1)}（補正前）</p>
    <p class="costume-rate"></p><p>${damage}</p>`
}

function costumeCard(n) {
  const d = tree.details(n, 1)
  const power = !d.power ? '' : n.magicPower ? '物理' + (d.power - d.magicPower) + '＋魔法' + d.magicPower :
    '威力' + (n.maxHits ? '最大 ' : '') + (d.hits === 1 ? d.power : d.power / d.hits + '×' + d.hits)
  return `<article class="costume-card">
    <button type="button" data-costume="${n.id}" aria-label="${n.item}　${n.name}">
      <span class="costume-pick">${icon('plus')}${icon('check')}</span>
      <span class="costume-name"><small><em>${n.rarity}</em>${n.slot} · ${n.item}</small><b>${n.name}</b></span>
      <span class="costume-delta">${d.power ? '' : '<small>DPS対象外</small>'}</span>
      <span class="costume-facts"><span><em>${n.type}</em> ${power}</span>
        <span>${d.cast ? '詠唱' + seconds(d.cast) + '秒' : d.instant ? '<strong>無詠唱・別枠</strong>' : '無詠唱'}</span>
        <span>再使用${seconds(d.cooldown)}秒</span></span>
    </button>
    <details>
      <summary><span>${n.element ? n.element + '属性 · ' : ''}MP ${n.mp}</span> ${d.power ? '効果・与ダメージ' : '効果を見る'} ${icon('down')}</summary>
      ${n.effect ? `<p>${n.effect}</p>` : ''}
      ${d.power ? costumeDamage(n, d) : '<p>選択して保存できます。補助効果や使用時間はDPSに反映しません。</p>'}
    </details>
  </article>`
}

// 同じ分類の中ではいずれか、種類・レアリティ・選択状態の間ではすべての条件を満たすものを表示する。
function costumeMatcher(active, search = '', group = '') {
  const normalize = s => s.normalize('NFKC').toLowerCase().replace(/\s/g,'')
  const query = normalize(search)
  const types = ['物理','魔法','補助'].filter(type => active.has(type))
  const rarities = ['SR','LR'].filter(rarity => active.has(rarity))
  return (n, selected) => {
    if (active.has('選択中') && !selected) return false
    if (rarities.length && !rarities.includes(n.rarity)) return false
    if (types.length && !types.some(type => n.type === type ||
      (n.type === '複合' && (type === '物理' || type === '魔法')))) return false
    if (query && !normalize(n.item + n.name).includes(query)) return false
    switch (group) {
      case '無詠唱': return n.cast === 0
      case '頭・肩': return n.slot === '頭' || n.slot === '肩'
      case 'セット': return n.slot === 'セット'
      default: return true
    }
  }
}

function showCostumes() {
  const setting = (key, label, options, format = v => v + '秒') => `<label>${label}
    <select name="${key}">${options.map(v => `<option value="${v}" ${tree[key] === v ? 'selected' : ''}>${format(v)}</option>`).join('')}</select></label>`
  showDialog('オシャレスキル', `
    <div class="costume-head">
      <div class="costume-result" aria-live="polite"></div>
      <div class="costume-interval">
        ${setting('costumeInterval','詠唱ありの間隔',CostumeSkills.intervals, v => v ? v + '秒' : '制限なし')}
        <output aria-live="polite"></output>
      </div>
      <div class="costume-budget"><span></span><button aria-controls="costumeSettings" aria-expanded="false">計算設定 ${icon('down')}</button></div>
      <div class="costume-track"><i></i></div>
      <div class="costume-instant">無詠唱（別枠）<output aria-live="polite"></output>
        <button class="costume-clear">全解除</button>
      </div>
    </div>
    <div class="costume-scroll">
      <div id="costumeSettings" hidden>
        <div>${setting('actionTime','最短の操作時間',CostumeSkills.actionTimes)}${setting('swapTime','持ち替え時間',CostumeSkills.swapTimes)}</div>
        <p>無詠唱の攻撃は再使用ごとに別枠で加算します。持ち替えや操作に時間はかからず、ほかの技の回数も減りません。</p>
        <p>使用間隔は詠唱のある攻撃で共有します。10秒なら合計で毎分6回まで。「制限なし」でも各装備の再使用時間とスキル回しの空き時間を考慮します。</p>
        <p>職業・継承の攻撃を優先し、時間と回数の範囲でDPSが最も増える組み合わせを選びます。連発技があれば、同じ時間に撃てた威力を引きます。</p>
        <p>最短操作と持ち替えは仮に各1秒です。持ち替えない場合は0秒にできます。1回の所要時間は詠唱と最短の操作時間の長い方です。詠唱ありのオシャレには毎回、持ち替え時間を足します。各装備の詠唱＋再使用より短い間隔では使いません。</p>
        <p>敵1体への威力を基にした長期平均です。隙間の長さや発動順は再現しません。通常攻撃は継続し、継続ダメージや追加効果はDPSに含めません。神閃夜光蟲は最大5撃で計算します。</p>
      </div>
      <div class="costume-tools">
        <div class="costume-search">
          <input type="search" placeholder="装備名・スキル名" aria-label="装備名・スキル名で検索">
          <select aria-label="オシャレの絞り込み">
            <option value="">全装備</option>
            <option>セット</option><option>頭・肩</option><option>無詠唱</option>
          </select>
        </div>
        <div class="costume-filters" role="group" aria-label="絞り込み（複数選択可）">
          ${['すべて','物理','魔法','補助','SR','LR','選択中'].map(v => `<button data-kind="${v}">${v}</button>`).join('')}
        </div>
      </div>
      <div class="costume-list">${CostumeSkills.skills.map(costumeCard).join('')}</div>
      <p class="costume-empty" hidden>該当する装備がありません。</p>
    </div>`, 'costume-dialog')
  const scroller = $('.costume-scroll')
  const settings = $('#costumeSettings')
  const settingsButton = $('.costume-budget button')
  const cards = [...modal.querySelectorAll('.costume-card')]
  const clear = $('.costume-clear')
  const filters = [...modal.querySelectorAll('[data-kind]')]
  const search = $('.costume-search input')
  const group = $('.costume-search select')
  const active = new Set()

  function update() {
    const build = tree.snapshot()
    const {costume, bestCast, baseDps, combinedDps} = tree.dps()
    const {available, used, rate, rateLimit} = costume
    $('.costume-result').innerHTML = `<span>オシャレ前<b>${baseDps.toFixed(1)}</b></span>${icon('right')}
      <span>${tree.job.name}DPS<b>${combinedDps.toFixed(1)}</b></span>
      <span>増加DPS<b>${difference(combinedDps,baseDps)}</b></span>`
    const perMinute = r => Number((r * 60).toFixed(2))
    const limit = Number.isFinite(rateLimit) ? ' / ' + perMinute(rateLimit) : ''
    $('.costume-interval output').innerHTML = `毎分 <b>${perMinute(rate)}</b>${limit} 回`
    const label = bestCast ? '連発と入れ替え' : '待ち時間を使用'
    $('.costume-budget span').textContent = label + '　' + (used * 60).toFixed(1) + ' / ' + (available * 60).toFixed(1) + '秒/分'
    $('.costume-track i').style.width = (available ? used / available * 100 : 0) + '%'
    $('.costume-instant output').textContent = difference(costume.instantGain,0) + ' DPS'
    const matches = costumeMatcher(active, search.value, group.value)
    const showAll = !active.size && !search.value.trim() && !group.value
    clear.disabled = !tree.costumes.length
    for (const button of filters) {
      const kind = button.dataset.kind
      button.setAttribute('aria-pressed', kind === 'すべて' ? showAll : active.has(kind))
      if (kind === '選択中') button.textContent = '選択中 ' + tree.costumes.length
    }
    cards.forEach((card, i) => {
      const n = CostumeSkills.skills[i]
      const selected = tree.costumes.includes(n.id)
      card.hidden = !matches(n, selected)
      if (card.hidden) return
      card.querySelector('button').setAttribute('aria-pressed', selected)
      if (!n.power) return
      // 未選択の差分も、追加後に全装備を再配分して求める。
      const trial = selected ? costume : tree.dpsForBuild({...build, costumes:[...tree.costumes,n.id]}).costume
      const row = trial.rows.find(r => r.node === n)
      const delta = selected ? difference(row.contribution, 0) : difference(trial.gain, costume.gain)
      card.querySelector('.costume-delta').innerHTML = `<small>${selected ? '寄与DPS' : '追加で'}</small><b>${delta}</b>`
      if (row.instant) {
        card.querySelector('.costume-rate').textContent = `別枠で約${perMinute(row.rate)}回/分。使用間隔や空き時間の制限を受けません。`
        return
      }
      const atLimit = trial.rate >= trial.rateLimit - 1e-10
      const usage = row.rate > 1e-10 ? `約${perMinute(row.rate)}回/分` :
        row.net <= 0 ? '連発の方が同等以上のため見送り' :
        atLimit ? '使用間隔の上限に達したため見送り' : '空き時間がないため見送り'
      card.querySelector('.costume-rate').textContent = (selected ? '使用目安' : '追加した場合') + '　' + usage +
        (bestCast ? '（' + bestCast.name + 'と比較）' : '')
    })
    $('.costume-empty').hidden = cards.some(c => !c.hidden)
  }

  function apply(changes) {
    if (tree.apply({...tree.snapshot(), ...changes})) {
      update()
      renderMetrics(tree.dps())
    }
  }
  settingsButton.onclick = () => {
    settings.hidden = !settings.hidden
    settingsButton.setAttribute('aria-expanded', !settings.hidden)
    scroller.scrollTop = 0
  }
  const changeTime = e => apply({[e.target.name]:Number(e.target.value)})
  $('.costume-interval select').onchange = changeTime
  settings.onchange = changeTime
  function refreshList() {
    update()
    if (settings.hidden) scroller.scrollTop = 0
  }
  search.oninput = group.onchange = refreshList
  for (const button of filters) button.onclick = () => {
    const kind = button.dataset.kind
    if (kind === 'すべて') {
      active.clear()
      group.value = search.value = ''
    } else if (active.has(kind)) {
      active.delete(kind)
    } else {
      active.add(kind)
    }
    refreshList()
  }
  clear.onclick = () => apply({costumes:[]})
  $('.costume-list').onclick = e => {
    const button = e.target.closest('[data-costume]')
    if (!button) return
    const id = button.dataset.costume
    const costumes = tree.costumes.includes(id) ? tree.costumes.filter(v => v !== id) : [...tree.costumes, id]
    apply({costumes})
  }
  modal.addEventListener('close', () => {
    const scroll = content.querySelector('.detail-scroll, .overview-body').scrollTop
    render()
    content.querySelector('.detail-scroll, .overview-body').scrollTop = scroll
    if (!compact.matches) content.querySelector('[data-action="costume"]')?.focus({preventScroll:true})
  }, { once:true })
  update()
}

if (typeof module !== 'undefined') module.exports = costumeMatcher
