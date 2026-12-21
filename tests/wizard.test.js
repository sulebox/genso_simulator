
const { test } = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree.js')
const wizard = require('../jobs/wizard.js')
const node = id => wizard.nodes.find(n => n.id === id)
const up = (tree, id, times = 1) => {
  for (let i = 0; i < times; i++) assert(tree.change(node(id), 1), id)
}

test('ウィザードの3方向の起点、24マスのプレビュー、Lv.5の変化', () => {
  const t = new SkillTree(wizard)
  assert.deepEqual(t.nodes.filter(n => t.canRaise(n)).map(n => n.id), ['fire','poison','arcana'])
  assert.equal(t.nodes.filter(n => n.max === 5).length, 15)
  assert.equal(t.nodes.filter(n => n.stat).length, 9)
  assert.equal(t.nodes.filter(n => n.inherited).length, 3)
  for (const n of t.nodes) {
    for (let lv = 1; lv <= n.max; lv++) {
      const d = SkillTree.details(n, lv)
      assert(d.name && d.type && d.effect && !/undefined|NaN/.test(d.effect))
      if (lv === 5) assert.notEqual(n.name, d.name)
      if (d.type !== 'パッシブ') assert([d.mp, d.cast, d.cooldown].every(Number.isFinite))
      assert(Number.isFinite(SkillTree.perSecond(d)))
    }
  }
  assert.equal(t.spent, 0)
  assert.equal(t.dps().skillTotal, 0)
  assert.equal(t.dps().bestCast, null)
  assert(!t.canRaise(node('explosion')))
  assert.deepEqual(t.path(node('explosion')).map(n => n.id),
    ['fire','thunder','frost','firebolt','thunderBlast','frostStrike','blizzard','explosion'])
})

test('MPと知力の経由マスを最大2つ自動解放し、1操作で取り消す', () => {
  const t = new SkillTree(wizard)
  up(t, 'poison')
  assert.equal(t.raisePlan(node('freeze')).cost, 2)
  assert(!t.canRaise(node('lesser')))
  up(t, 'freeze')
  assert.equal(t.levels.mpLeft, 1)
  up(t, 'lesser')
  assert.equal(t.spent, 5)
  assert.equal(t.bonuses().flat.最大MP, 80)
  const plan = t.raisePlan(node('dispel'))
  assert.equal(plan.cost, 3)
  assert.deepEqual(plan.via.map(n => n.id), ['intBottom', 'inheritInt'])
  up(t, 'dispel')
  assert.equal(t.spent, 8)
  assert.equal(t.bonuses().flat.知力, 80)
  t.undo()
  assert.equal(t.spent, 5)
  assert.equal(t.bonuses().flat.知力, undefined)
  up(t, 'intBottom')
  assert.equal(t.raisePlan(node('dispel')).cost, 2)
  up(t, 'dispel')
  assert(t.removeBranch(node('freeze')))
  assert.deepEqual(t.levels, {poison:1,mpLeft:1})
})

test('攻撃魔法8種の全40段階。詠唱のみ、再使用のみ、両方ある場合の単体DPS', () => {
  const values = {
    fire: [[113,139,171,210,258], [2,2.2,2.4,2.6,12]],
    thunder: [[208,252,305,369,446], [2,2.2,2.4,2.6,14]],
    frost: [[315,381,461,558,675], [3,3.2,3.4,3.6,17]],
    firebolt: [[540,653,790,956,1157], [4,4.4,4.8,5.2,8]],
    thunderBlast: [[648,778,934,1121,1256], [4,4.4,4.8,5.2,12]],
    frostStrike: [[765,918,1102,1322,793*2], [5,5.3,5.6,5.9,6.5]],
    blizzard: [[393,550,770,1078,1509+679], [36,37,32,33,34.5]],
    explosion: [[615,861,1205,1687,2362], [37,38,33,34,36]]
  }
  for (const [id,[power,interval]] of Object.entries(values)) {
    for (let i = 0; i < 5; i++) {
      const d = SkillTree.details(node(id), i+1)
      assert.equal(d.power, power[i])
      assert.equal(d.interval, interval[i])
      assert.equal(d.magicPower, power[i])
      assert.equal(d.dps, (power[i]/interval[i]).toFixed(1))
      assert.equal(SkillTree.perSecond(d, 1.25), power[i]/interval[i])
    }
  }
})

test('連発できる攻撃魔法を詠唱1秒あたりの威力で比べ、最高の1つだけを使う', () => {
  const t = new SkillTree(wizard)
  up(t, 'fire')
  up(t, 'thunder')
  assert.equal(t.dps().skillTotal, 104)
  assert.equal(t.dps().bestCast.name, 'サンダー')
  up(t, 'frost')
  assert.equal(t.dps().skillTotal, 105)
  assert.equal(t.dps().bestCast.name, 'フロスト')
  // 威力252のサンダーは威力315のフロストより詠唱が短い。
  up(t, 'thunder')
  assert.equal(t.dps().skillTotal, 252 / 2.2)
  assert.equal(t.dps().bestCast.level, 2)
  up(t, 'fire', 3)
  assert.equal(t.dps().skillTotal, 252 / 2.2)
  up(t, 'thunder', 2)
  const plan = t.raisePlan(node('thunder'))
  assert.equal(t.dps(plan.levels).bestCast.name, 'フロスト')
  assert.equal(t.dps(plan.levels).skillTotal, 105 + 446/14)
  assert.equal(t.dps().bestCast.name, 'サンダー')
  up(t, 'thunder')
  assert.equal(t.dps().bestCast.name, 'フロスト')
  assert.equal(t.dps().skillTotal, 105 + 446/14)
  t.undo()
  assert.equal(t.dps().skillTotal, 369 / 2.6)
})

test('ヘルファイアのみでもDPSが加算され、最大ヒットと取り消しが反映される', () => {
  const t = new SkillTree(wizard)
  up(t, 'fire')
  assert.equal(t.dps().skillTotal, 56.5)
  up(t, 'fire', 4)
  assert.equal(t.dps().skillTotal, 21.5)
  assert.equal(t.dps().skills[0].value, 21.5)
  assert(t.setMaxHits(true))
  assert.equal(t.spent, 5)
  assert.equal(t.dps().bestCast, null)
  assert.equal(t.dps().skillTotal, 43)
  assert.equal(t.dps().skills[0].value, 43)
  const saved = t.snapshot()
  t.undo()
  assert.equal(t.dps().skillTotal, 21.5)
  assert.equal(t.dps().skills[0].value, 21.5)
  assert(t.apply(saved))
  assert(!t.valid({levels:{},maxHits:'false'}))
  assert(!t.setLowHp(true))
  assert(t.maxHits)
  assert.equal(SkillTree.details(node('firebolt'), 5, false, true).power, 3389)
  const explosion = [615+128*3,861+154*3,1205+154*4,1687+185*5,2362]
  for (let i = 0; i < 5; i++) {
    assert.equal(SkillTree.details(node('explosion'), i+1, false, true).power, explosion[i])
  }
})

test('最高の詠唱魔法と、詠唱なしの各攻撃を1回ずつ数える。レベルを下げると連発候補に戻る', () => {
  const t = new SkillTree(wizard)
  up(t, 'fire', 5)
  up(t, 'thunder')
  assert.equal(t.dps().bestCast.name, 'サンダー')
  assert.equal(t.dps().skillTotal, 104 + 21.5)
  up(t, 'thunder', 4)
  assert.equal(t.dps().bestCast, null)
  assert.equal(t.dps().skillTotal, 21.5 + 446/14)
  up(t, 'frost', 5)
  const allInstant = 258/12 + 446/14 + 675/17
  assert.equal(t.dps().skillTotal, allInstant)
  assert.deepEqual(t.dps().instants.map(s => s.name), ['ヘルファイア','クイックサンダー','フリートフロスト'])
  up(t, 'firebolt')
  up(t, 'thunderBlast')
  assert.equal(t.dps().skillTotal, 648/4 + allInstant)
  assert(t.change(node('fire'), -1))
  assert.equal(t.dps().skillTotal, 648/4 + (446/14 + 675/17))
  assert.equal(t.dps().instants.length, 2)
  t.undo()
  assert.equal(t.dps().skillTotal, 648/4 + allInstant)
})

test('詠唱の終了を待つ場合は再使用できる最初の切れ目で使う。保存、プレビュー、旧構成にも対応', () => {
  const t = new SkillTree(wizard)
  up(t, 'fire', 5)
  up(t, 'thunder')
  assert(t.setWaitForCast(true))
  assert.equal(t.dps().instants[0].useInterval, 12)
  assert.equal(t.dps().skillTotal, 125.5)
  const plan = t.raisePlan(node('thunder'))
  assert.equal(t.dps(plan.levels).instants[0].useInterval, 13.2)
  up(t, 'thunder')
  assert.equal(t.dps().instants[0].value, 21.5)
  assert.equal(t.dps().skillTotal.toFixed(1), '134.1')
  assert(t.setMaxHits(true))
  assert.equal(t.dps().skillTotal.toFixed(1), '153.6')
  const saved = t.snapshot()
  assert(!t.valid({...saved,waitForCast:'false'}))
  assert(t.apply({levels:saved.levels, maxHits:true}))
  assert.equal(t.waitForCast, false)
  assert.equal(t.dps().skillTotal, 252/2.2 + 43)
  t.undo()
  assert.deepEqual(t.snapshot(), saved)
  up(t, 'thunder', 3)
  assert.equal(t.dps().bestCast, null)
  assert.equal(t.dps().skillTotal, 43 + 446/14)
})

test('ポイズンとフリーズの合計威力を表示し、割合ダメージや毒をDPSに含めない', () => {
  const t = new SkillTree(wizard)
  for (const total of [144,240,370,552,0]) {
    up(t, 'poison')
    assert.equal(SkillTree.details(node('poison'), t.levels.poison).delayed, total)
  }
  up(t, 'freeze', 4)
  assert.equal(SkillTree.details(node('freeze'), 4).delayed, 350)
  up(t, 'freeze')
  assert.equal(SkillTree.details(node('freeze'), 5).delayed, 900)
  assert.equal(t.dps().skillTotal, 0)
})

test('術士の心得、マジックシールドの効果切り替えと知力・詠唱速度の集計', () => {
  const t = new SkillTree(wizard)
  up(t, 'arcana', 4)
  up(t, 'shield', 4)
  assert.deepEqual(t.bonuses(), {
    flat:{最大MP:90, 防御力:500, ガード値:75, クリ耐性:50},percent:{最大MP:15, 防御力:25}
  })
  up(t, 'arcana')
  up(t, 'shield')
  up(t, 'guidance', 5)
  assert.equal(t.raisePlan(node('inheritCast')).cost, 3)
  up(t, 'inheritCast')
  assert.deepEqual(t.bonuses(), {
    flat:{最大MP:80, 知力:250, 精神:170, 火耐性:20, 水耐性:20, 風耐性:20, 物理耐性:100, 詠唱速度:8},
    percent:{最大MP:20}
  })
  assert.equal(SkillTree.details(node('arcana'),5).type,'パッシブ')
  assert.equal(t.statEffects().find(e => e.node.id === 'guidance').duration, '3分')
})

test('ウィザード全84 SP。ほかの職業とは試算条件と保存データを共有しない', () => {
  const t = new SkillTree(wizard)
  for (const n of t.nodes) up(t, n.id, n.max)
  assert.equal(t.spent, 84)
  assert(t.nodes.every(n => !t.canRaise(n)))
  assert.equal(t.bonuses().flat.知力,330)
  assert.equal(t.bonuses().flat.最大MP,160)
  assert.equal(t.dps().skills.length,8)
  assert.deepEqual(t.dps().skills.filter(r => r.repeatable).map(r => r.name),
    ['ヘルフレイム','サンダースコール','フロストキャノン'])
  assert.equal(t.dps().bestCast.name, 'フロストキャノン')
  assert.equal(t.dps().instantTotal, 258/12 + 446/14 + 675/17)
  assert.equal(t.dps().skillTotal, 1586/6.5 + t.dps().instantTotal)
  const gaps = t.dps(t.levels, false, false, true)
  assert.deepEqual(gaps.instants.map(s => s.useInterval), [13,19.5,19.5])
  assert.equal(gaps.skillTotal.toFixed(1), '321.3')
  const normal = t.snapshot()
  t.setMaxHits(true)
  assert.equal(t.dps().bestCast.name, 'ヘルフレイム')
  assert.equal(t.dps().skillTotal, 3389/8 + (516/12 + 446/14 + 675/17))
  assert.equal(t.dps(normal.levels, false, normal.maxHits).skillTotal.toFixed(1), '337.1')
  assert.equal(t.dps().skillTotal.toFixed(1), '538.2')
  const maxGaps = t.dps(t.levels, false, true, true)
  assert.deepEqual(maxGaps.instants.map(s => s.useInterval), [16,16,24])
  assert.equal(maxGaps.skillTotal.toFixed(1), '511.9')
  const saved = t.snapshot()
  for (const other of [require('../jobs/fighter.js'),require('../jobs/thief.js')]) {
    const b = new SkillTree(other)
    assert(!b.setMaxHits(true))
    assert(!b.setWaitForCast(true))
    assert(!b.apply(saved))
  }
  t.reset()
  assert.equal(t.spent,0)
  t.undo()
  assert.deepEqual(t.snapshot(),saved)
  t.undo()
  assert.equal(t.dps().bestCast.name, 'フロストキャノン')
})

