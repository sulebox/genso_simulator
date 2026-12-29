'use strict'

// GENSOwiki「LRオシャレ装備/SRオシャレ装備専用スキル一覧」右手SRの攻撃技。
// 威力は敵1体への直接攻撃の合計。属性と、ダメージが参照するステータスは別。
class RightHand {
  static skills = [
    { id:'shining', item:'王道の細剣', name:'シャイニングソード', element:'光',
      power:900, cast:1.8, cooldown:60, mp:40, effect:'60秒間、自分の命中を5%上げる。' },
    { id:'thrust', item:'ソウルランス', name:'ライトニングスラスト', element:'風',
      power:944, hits:2, cast:1.8, cooldown:60, mp:65 },
    { id:'purge', item:'竜口銃', name:'パージカッター', element:'物理',
      power:944, hits:2, cast:2, cooldown:60, mp:65 },
    { id:'headshot', item:'ハイビームライフル', name:'ヘッドショット', element:'火',
      power:990, cast:2, cooldown:60, mp:70 },
    { id:'rebellion', item:'反逆の証', name:'破壊の剣撃', element:'物理',
      power:1050, hits:2, cast:1.8, cooldown:60, mp:65 },
    { id:'shadowless', item:'救国兵団の長剣', name:'無影剣', element:'物理',
      power:750, hits:5, cast:0, cooldown:60, mp:50, effect:'命中時、低確率でバーストゲージが大きく増える。' },
    { id:'cursed', item:'契約剣・黒之王', name:'カースドスラッシュ', element:'魔',
      power:1000, magicPower:500, hits:2, cast:1.8, cooldown:60, mp:40, effect:'60秒間、自分の速さを5%上げる。' },
    { id:'dark', item:'宵闇の杖', name:'暗黒の滴（しずく）', element:'闇',
      power:1400, magical:true, delayed:90, delayedHits:6, cast:3.5, cooldown:60, mp:75 },
    { id:'water', item:'虜', name:'災厄の水流', element:'水',
      power:1400, magical:true, delayed:90, delayedHits:6, cast:3.5, cooldown:60, mp:75 },
    { id:'freeze', item:'戦術兵器・絶', name:'フリーズランス', element:'水',
      power:1400, magical:true, cast:4.5, cooldown:120, mp:80, effect:'最大4体を攻撃。60秒間、相手の速さを5%下げる。' },
    { id:'firefly', item:'華蝶扇『緋風』', name:'神閃夜光蟲', element:'闇',
      power:1500, hits:5, maxHits:true, magical:true, cast:4.5, cooldown:120, mp:80,
      effect:'範囲内に最大5撃。20秒間、防御力を20%下げる。自動攻撃中はバーストゲージが増加。' }
  ].map(n => ({max:1, effect:'', ...n, type:n.magical ? '魔法' : n.magicPower ? '複合' : '物理'}))

  // 操作の実測値がないので、持ち替えの手間と無詠唱技の占有時間は変更可能にする。
  static defaultTime = 1
  static defaultInterval = 10
  static intervals = Array.from({length:61}, (_, i) => i) // 0 は共通の回数制限なし
  static actionTimes = Array.from({length:16}, (_, i) => (5 + i) / 10)
  static swapTimes = [0, 0.5, 1, 1.5, 2, 3]

  static valid({costumes = [], actionTime = this.defaultTime, swapTime = this.defaultTime,
    costumeInterval = this.defaultInterval}) {
    return this.intervals.includes(costumeInterval) && this.actionTimes.includes(actionTime) && this.swapTimes.includes(swapTime) &&
      Array.isArray(costumes) && costumes.length <= this.skills.length &&
      new Set(costumes).size === costumes.length && costumes.every(id => this.skills.some(n => n.id === id))
  }

  // 長期平均の1秒を配分する。職業・継承で実際に採用した再使用待ちのある技を優先。
  // 連発魔法がある場合は、同じ時間で撃てた分を差し引いた純増だけを集計する。
  static rotation(Tree, report, build) {
    const { costumes = [], actionTime = this.defaultTime, swapTime = this.defaultTime } = build
    const interval = build.costumeInterval ?? this.defaultInterval
    const rateLimit = interval ? 1 / interval : Infinity
    const reserved = report.skills.reduce((sum, r) => {
      if (!r.contribution || r.repeatable) return sum
      return sum + Math.max(r.cast, actionTime) / (r.useInterval ?? r.interval)
    }, 0)
    const available = Math.max(0, 1 - reserved)
    const repeatDps = report.bestCast?.value ?? 0
    const rows = this.skills.filter(n => costumes.includes(n.id)).map(node => {
      const d = Tree.details(node, 1, false, false, false, build)
      const duration = Math.max(d.cast, actionTime) + swapTime
      const value = Tree.perSecond(d, report.factor, report.magicFactor)
      const net = value * d.interval - repeatDps * duration
      return {node, duration, interval:d.interval, value, net}
    })
    const rates = this.allocate(rows, available, rateLimit)
    let used = 0, rate = 0, gain = 0
    rows.forEach((r, i) => {
      r.rate = rates[i]
      r.contribution = r.rate * r.net
      used += r.rate * r.duration
      rate += r.rate
      gain += r.contribution
    })
    return { rows, available, used, rate, rateLimit, gain }
  }

  // 使用時間と使用回数を全装備で共有。各装備は詠唱＋再使用の間隔を守る。
  // まず時間だけを制約に、1秒あたりの純増が大きい順に配分する。
  static allocate(rows, available, rateLimit) {
    function plan(penalty) {
      const order = rows.map((r,i) => ({i, score:(r.net - penalty) / r.duration}))
        .sort((a,b) => b.score - a.score)
      const rates = Array(rows.length).fill(0)
      let time = available, rate = 0
      for (const {i,score} of order) {
        if (time <= 0 || score <= 0) break
        const {duration,interval} = rows[i]
        rates[i] = Math.min(time / duration, 1 / interval)
        time -= rates[i] * duration
        rate += rates[i]
      }
      return {rates,rate}
    }

    let over = plan(0)
    if (over.rate <= rateLimit) return over.rates

    // 回数が足りないときは、1回ごとの仮のコストを上げて高威力の技を優先。
    // 上限をまたぐ2通りの配分を混ぜて、時間内で使える回数をちょうど満たす。
    let low = 0, high = Math.max(...rows.map(r => r.net))
    let under = plan(high)
    for (let step = 0; step < 48; step++) {
      const mid = (low + high) / 2
      const next = plan(mid)
      if (next.rate > rateLimit) {
        low = mid
        over = next
      } else {
        high = mid
        under = next
      }
    }
    const weight = (rateLimit - under.rate) / (over.rate - under.rate)
    return under.rates.map((v,i) => v + weight * (over.rates[i] - v))
  }
}

if (typeof module !== 'undefined') module.exports = RightHand
