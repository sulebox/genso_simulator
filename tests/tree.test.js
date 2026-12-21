const { test } = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree.js')
const job = require('../jobs/thief.js')
const node = id => job.nodes.find(n => n.id === id)

test('初期状態ではシーフ直下の2マスのみ解放できる。プレビューは消費なし', () => {
  const t = new SkillTree(job)
  assert.equal(t.nodes.length, 21)
  assert.deepEqual(t.nodes.filter(n => t.canRaise(n)).map(n => n.id), ['feint', 'insight'])
  assert(!t.change(job.root, 1))
  assert(!t.change(node('rush'), 1))
  for (const n of t.nodes) {
    for (let i = 1; i <= n.max; i++) {
      const view = SkillTree.details(n, i)
      assert(view.name && view.type && view.effect && !view.effect.includes('undefined'))
      if (n.max === 5 && i === 5) assert.notEqual(view.name, n.name)
    }
  }
  assert.equal(t.spent, 0)
  assert.equal(t.dps().skillTotal, 0)
  assert.deepEqual(t.dps().skills, [])
})

test('シーフの攻撃スキルのみをDPSに含める', () => {
  const t = new SkillTree(job)
  assert(t.change(node('feint'), 1))
  const report = t.dps()
  assert.equal(report.skillTotal.toFixed(1), '20.0')
  assert.deepEqual(report.skills.map(row => row.node.id), ['feint'])
  assert(!('extras' in report || 'total' in report))
})

test('魔封撃から影当身を選ぶと、経路上の攻撃力+40を含めて1回で解放・取り消しができる', () => {
  const t = new SkillTree(job)
  const sleep = node('sleep'), attack = node('attackUpper')
  for (const id of ['feint','shadow']) assert(t.change(node(id), 1))
  assert.equal(t.status(sleep), 'locked')
  assert(!t.change(sleep, 1))
  assert(t.change(node('seal'), 1))
  const before = t.snapshot()
  const plan = t.raisePlan(sleep)
  assert.equal(t.status(sleep), 'available')
  assert.equal(plan.cost, 2)
  assert.deepEqual(plan.via, [attack])
  assert.equal(t.dps(plan.levels).skillTotal, 49.25)
  assert(!t.change(node('snare'), 1))
  assert.deepEqual(t.snapshot(), before)
  assert.equal(t.spent, 3)
  assert(t.change(sleep, 1))
  assert.equal(t.spent, 5)
  assert.equal(t.level(attack), 1)
  assert.equal(t.level(node('attackLeft')), 0)
  assert.equal(t.level(sleep), 1)
  assert.equal(t.bonuses().flat.攻撃力, 40)
  assert.equal(t.dps().skillTotal, 49.25)
  assert.equal(t.status(node('snare')), 'available')
  assert(t.change(sleep, 1))
  assert.equal(t.spent, 6)
  t.undo()
  assert.equal(t.spent, 5)
  t.undo()
  assert.deepEqual(t.snapshot(), before)
  assert.equal(t.bonuses().flat.攻撃力, undefined)
  assert(t.change(attack, 1))
  assert.equal(t.raisePlan(sleep).cost, 1)
  assert(t.change(sleep, 1))
  assert.equal(t.spent, 5)
  t.undo()
  assert.equal(t.level(attack), 1)
})

test('分岐で共有する速さ+40は1回だけ取得し、枝の解除と保存に反映する', () => {
  const t = new SkillTree(job)
  assert(t.change(node('insight'), 1))
  assert(!t.canRaise(node('rush')))
  assert.equal(t.raisePlan(node('feign')).cost, 2)
  assert(t.change(node('dodge'), 1))
  assert.equal(t.spent, 3)
  assert.equal(t.raisePlan(node('feign')).cost, 1)
  assert(t.change(node('feign'), 1))
  assert.equal(t.spent, 4)
  assert.equal(t.bonuses().flat.速さ, 290)
  assert.equal(t.level(node('speedMiddle')), 1)
  assert.equal(t.level(node('speedRight')), 0)
  const copy = new SkillTree(job)
  assert(copy.apply(t.snapshot()))
  assert(copy.change(node('rush'), 1))
  assert.equal(copy.spent, 6)
  assert.equal(copy.level(node('speedLower')), 1)
  assert(copy.removeBranch(node('speedMiddle')))
  assert.deepEqual(copy.levels, { insight: 1 })
  copy.undo()
  assert.equal(copy.spent, 6)
})

test('画像の31 SPからそのまま強化でき、固定加算マスではDPSが変わらない', () => {
  const t = new SkillTree(job)
  const levels = {feint:5, shadow:1, attackLeft:1, vital:4, seal:4, attackUpper:1, sleep:4, snare:1, insight:5, gale:5}
  for (const [id, lv] of Object.entries(levels)) {
    for (let i = 0; i < lv; i++) assert(t.change(node(id), 1))
  }
  assert.equal(t.spent, 31)
  assert.equal(t.dps().skillTotal.toFixed(1), '208.9')
  assert(t.change(node('seal'), 1))
  assert.equal(t.spent, 32)
  assert(t.dps().skillTotal > 209)
  t.undo()
  assert.deepEqual(t.bonuses(), { flat: { 攻撃力: 80, 速さ: 140, 器用: 140 }, percent: { 速さ: 20, 攻撃力: 8 } })
  assert.equal(SkillTree.details(node('insight'), 5).type, 'パッシブ')
  assert.equal(SkillTree.details(node('gale'), 5).name, '砂嵐の陣')
  const before = t.dps().skillTotal
  assert(t.change(node('inheritAttack'), 1))
  assert.equal(t.spent, 32)
  assert.equal(t.dps().skillTotal, before)
  assert.equal(t.bonuses().flat.攻撃力, 120)
  const snapshot = t.snapshot()
  t.reset()
  assert.equal(t.spent, 0)
  t.undo()
  assert.deepEqual(t.snapshot(), snapshot)
})

test('全マスを同時に最大化できる。分岐元だけの削除とスキル単体のレベル超過は防ぐ', () => {
  for (const target of job.nodes) {
    const t = new SkillTree(job)
    const path = t.path(target)
    for (const n of path) assert(t.change(n, 1))
    for (let i = 1; i < target.max; i++) assert(t.change(target, 1))
    assert(!t.change(target, 1))
    if (path.length > 1) assert(!t.change(path.at(-2), -1))
    while (t.level(target)) assert(t.change(target, -1))
    assert(!t.change(target, -1))
  }
  const t = new SkillTree(job)
  assert(!t.apply({ levels: {feint:6} }))
  assert(!t.apply({ levels: {shadow:1} }))
  assert(!t.apply({ levels: {unknown:1} }))
  assert(!t.apply(null))
  for (const n of t.nodes) for (let i=0; i<n.max; i++) assert(t.change(n, 1))
  assert.equal(t.spent, 69)
  assert.deepEqual(t.bonuses(), {flat:{攻撃力:160, 速さ:600, 器用:290}, percent:{攻撃力:28, 速さ:30}})
})

test('画像の11 SP。疾風の陣を砂嵐の陣にすると速さと器用が各+140に切り替わる', () => {
  const t = new SkillTree(job)
  assert(t.apply({levels:{insight:5,speedMiddle:1}}))
  for (const add of [50,80,120,160,140]) {
    assert(t.change(node('gale'),1))
    assert.deepEqual(t.bonuses(), {flat:{速さ:40+add, 器用:add}, percent:{速さ:20, 攻撃力:8}})
  }
  assert.equal(t.spent,11)
  assert.equal(t.dps().skillTotal,0)
  const saved = t.snapshot()
  assert(t.change(node('gale'),-1))
  assert.deepEqual(t.bonuses().flat, {速さ:200,器用:160})
  t.undo()
  assert.deepEqual(t.bonuses().flat, {速さ:180,器用:140})
  t.reset()
  assert.deepEqual(t.bonuses(),{flat:{},percent:{}})
  assert(t.apply(saved))
  assert.deepEqual(t.bonuses().flat, {速さ:180,器用:140})
  for (let i=0; i<5; i++) assert(t.change(node('gale'),-1))
  assert.deepEqual(t.bonuses().flat, {速さ:40})
})

test('分岐の解除は対象の枝だけを戻し、1回の取り消しで全体を復元する', () => {
  const t = new SkillTree(job)
  const levels = {feint:2,insight:1,gale:5,speedMiddle:1,dodge:3,speedRight:1}
  assert(t.apply({levels}))
  assert(!t.removeBranch(node('gale')))
  assert(t.removeBranch(node('insight')))
  assert.deepEqual(t.levels,{feint:2})
  assert.equal(t.spent,2)
  t.undo()
  assert.deepEqual(t.levels,levels)
})

test('旧版の保存データを読み込み、旧上限を引き継がずに再保存できる', () => {
  const t = new SkillTree(job)
  assert(t.apply({ levels: {feint:1}, budget:1 }))
  assert(t.change(node('feint'), 1))
  assert.deepEqual(t.snapshot(), { levels: {feint:2} })
  assert.equal(t.dps().skillTotal, 25.4)
})

test('Lv.5でのみ盗賊の見切り・砂嵐の陣・アドレナリン・ハイをシーフDPSに乗算する', () => {
  const t = new SkillTree(job)
  assert(t.apply({levels:{feint:1, insight:4, gale:4, speedMiddle:1, dodge:4, speedLower:1, rush:4}}))
  assert.equal(t.dps().skillTotal, 20)
  assert(t.change(node('insight'), 1))
  assert.equal(t.dps().skillTotal, 21.6)
  assert(t.change(node('gale'), 1))
  assert.equal(t.dps().skillTotal.toFixed(1), '24.3')
  assert(t.change(node('rush'), 1))
  const result = t.dps()
  assert.equal(result.skillTotal.toFixed(1), '27.3')
  assert(t.change(node('dodge'), 1))
  assert.equal(t.dps().skillTotal, result.skillTotal)
  assert(t.change(node('rush'), -1))
  assert.equal(t.dps().skillTotal.toFixed(1), '24.3')
  t.reset()
  assert.equal(t.dps().buffs.length, 0)
})

test('DPS2の5構成でシーフの攻撃スキルだけを丸め前の値と照合', () => {
  const t = new SkillTree(job)
  const base = {feint:5, shadow:1, seal:4, attackUpper:1, sleep:4, attackLeft:1, vital:4, insight:5}
  const rush = {speedMiddle:1, dodge:1, speedLower:1, rush:5}
  const cases = [
    ['C3', { ...base, seal:5, gale:5 }, 196.01325000000003],
    ['C5', { ...base, snare:1, gale:5 }, 208.9356057692308],
    ['C7', { ...base, ...rush, seal:2, vital:3 }, 166.61700000000002],
    ['C9', { ...base, ...rush, feint:1, seal:1, vital:1, snare:2, gale:5 }, 161.25444951923077],
    ['C11', { ...base, ...rush, sleep:1, seal:1, vital:1, snare:1, gale:5 }, 141.18241586538463]
  ]
  for (const [cell, levels, expected] of cases) {
    assert(t.apply({levels}))
    assert(Math.abs(t.dps().skillTotal - expected) < 1e-10, cell)
  }
})

test('DPS2 の6種 × 5段階を、合計威力・秒数・DPSで照合', () => {
  const rows = [
    ["feint",[200,10,"20.0"],[254,10,"25.4"],[276,8,"34.5"],[338,8,"42.3"],[260,8,"32.5"]],
    ["sleep",[150,20,"7.5"],[193,16,"12.1"],[240,13,"18.5"],[293,10,"29.3"],[325,15,"21.7"]],
    ["seal",[180,30,"6.0"],[242,24,"10.1"],[312,20,"15.6"],[390,16,"24.4"],[455,18,"25.3"]],
    ["vital",[300,10,"30.0"],[363,10,"36.3"],[396,8,"49.5"],[468,8,"58.5"],[325,6,"54.2"]],
    ["shadow",[126,8,"15.8"],[150,8,"18.8"],[150,6.5,"23.1"],[180,6.5,"27.7"],[200,16,"12.5"]],
    ["snare",[150,13,"11.5"],[220,13,"16.9"],[300,13,"23.1"],[390,13,"30.0"],[390,13,"30.0"]]
  ]
  for (const [id, ...levels] of rows) levels.forEach((expected, index) => {
    const { power, cooldown, dps } = SkillTree.details(node(id), index + 1)
    assert.deepEqual([power, cooldown, dps], expected)
  })
  assert.equal(SkillTree.details(node('vital'), 4).hits, 3)
  assert.equal(SkillTree.details(node('vital'), 5).hits, 1)
  assert.equal(SkillTree.details(node('feint'), 4).hits, 2)
  assert.equal(SkillTree.details(node('feint'), 5).hits, 1)
})
