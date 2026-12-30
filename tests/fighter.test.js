
const { test } = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree.js')
const fighter = require('../jobs/fighter.js')
const thief = require('../jobs/thief.js')
const node = id => fighter.nodes.find(n => n.id === id)
const up = (t, id, times = 1) => {
  for (let i = 0; i < times; i++) assert(t.change(node(id), 1), id)
}

test('ファイターの起点と全マスのプレビュー', () => {
  const t = new SkillTree(fighter)
  assert.deepEqual(t.nodes.filter(n => t.canRaise(n)).map(n => n.id), ['slash', 'creed'])
  assert.equal(t.nodes.filter(n => n.max === 5).length, 13)
  assert.equal(t.nodes.filter(n => n.max === 1).length, 9)
  for (const n of t.nodes) {
    for (let level = 1; level <= n.max; level++) {
      const view = SkillTree.details(n, level)
      assert(view.name && view.type && view.effect && !/undefined|NaN/.test(view.effect))
      if (level === 5) assert.notEqual(view.name, n.name)
      if (view.type !== 'パッシブ') {
        assert([view.mp, view.cast, view.cooldown].every(Number.isFinite))
      }
    }
  }
  assert.equal(t.spent, 0)
  assert.equal(t.dps().skillTotal, 0)
  assert.equal(t.lowHp, false)
})

test('スラッシュの先は攻撃力のマスだけを自動解放し、まとめて元に戻せる', () => {
  const t = new SkillTree(fighter)
  up(t, 'slash')
  assert(!t.canRaise(node('ki')))
  assert(!t.canRaise(node('cleave')))
  assert.equal(t.raisePlan(node('strike')).cost, 2)
  up(t, 'strike')
  assert.deepEqual(t.levels, {slash:1, attackMiddle:1, strike:1})
  up(t, 'cleave')
  assert.equal(t.spent, 5)
  assert.equal(t.bonuses().flat.攻撃力, 80)
  t.undo()
  assert.equal(t.spent, 3)
  assert.equal(t.bonuses().flat.攻撃力, 40)
  assert(!t.change(node('attackMiddle'), -1))
  assert(t.removeBranch(node('attackMiddle')))
  assert.deepEqual(t.levels, {slash:1})
})

test('分岐前の防御力+80は重複して取得しない', () => {
  const t = new SkillTree(fighter)
  up(t, 'creed')
  up(t, 'valor')
  up(t, 'physique')
  assert.equal(t.spent, 4)
  assert.equal(t.raisePlan(node('inheritDefense')).cost, 1)
  up(t, 'inheritDefense')
  assert.equal(t.bonuses().flat.防御力, 160)
  up(t, 'stance')
  up(t, 'shield')
  up(t, 'guard')
  assert.equal(t.raisePlan(node('inheritEfficiency')).cost, 1)
  up(t, 'inheritEfficiency')
  assert.equal(t.spent, 10)
  assert.equal(t.bonuses().flat.防御効率, 8)
  assert.equal(t.dps().skillTotal, 0)
})

test('攻撃4種の全20段階と血獄撃の追撃', () => {
  const values = {
    slash: [[100,140,160,200,270], [4,4,4,4,5]],
    ki: [[200,230,250,300,600], [10,10,9,9,12]],
    strike: [[130,160,160,190,200], [7,7,5.5,5.5,7]],
    cleave: [[150,190,230,270,290], [8,8,8,8,9]]
  }
  for (const [id, [power, cooldown]] of Object.entries(values)) {
    for (let i = 0; i < 5; i++) {
      const d = SkillTree.details(node(id), i + 1)
      assert.equal(d.power, power[i])
      assert.equal(d.cooldown, cooldown[i])
      assert.equal(SkillTree.perSecond(d), power[i] / cooldown[i])
    }
  }
  assert.equal(SkillTree.details(node('strike'), 4, true).power, 190)
  const extra = SkillTree.details(node('strike'), 5, true)
  assert.equal(extra.hits, 2)
  assert.equal(extra.power, 600)
  assert.equal(extra.followUp.power, 400)
  assert.equal(extra.followUp.hits, 1)
  assert.equal(extra.magicPower, 0)
  assert.equal(SkillTree.perSecond(extra), 600/7)
})

test('火事場の物理追撃は血獄撃だけ。HP条件の切替で威力400を1回だけ加算', () => {
  const t = new SkillTree(fighter)
  t.setDamageStat('attack', 10000)
  up(t, 'slash')
  up(t, 'strike', 5)
  const detail = () => t.details(node('strike'),5)
  const base = t.dps().skillTotal
  assert.equal(t.damage(detail()).normal,2000)
  t.setLowHp(true)
  assert.equal(t.damage(detail().followUp).normal,4000)
  assert.equal(t.damage(detail()).normal,6000)
  assert(Math.abs(t.dps().skillTotal - base - 400/7) < 1e-9)
  t.setLowHp(false)
  assert.equal(t.dps().skillTotal,base)
})

test('カウンターのLv.4限定効果と物理部分だけのDPS補正', () => {
  const t = new SkillTree(fighter)
  up(t, 'slash')
  up(t, 'taunt')
  up(t, 'ki', 5)
  up(t, 'creed', 5)
  up(t, 'counter', 4)
  assert.equal(t.dps().factor, 1.05)
  assert.equal(t.bonuses().percent.攻撃力, 5)
  up(t, 'counter')
  assert.equal(t.dps().factor, 1)
  assert.equal(t.bonuses().percent.攻撃力, undefined)
  up(t, 'critical', 5)
  assert.equal(t.dps().skillTotal, 25 * 1.25 + 25 * 1.25 + 25)
  t.setLowHp(true)
  assert.equal(t.dps().skillTotal, 25 * 1.375 + 25 * 1.375 + 25)
})

test('全74 SPとHP条件で変化する能力・DPS・保存値', () => {
  const t = new SkillTree(fighter)
  for (const n of t.nodes) up(t, n.id, n.max)
  assert.equal(t.spent, 74)
  assert(t.nodes.every(n => !t.canRaise(n)))
  assert.equal(t.dps().skillTotal.toFixed(1), '199.7')
  const base = t.bonuses()
  assert.deepEqual(base.flat, {攻撃力:160, 防御力:320, ガード値:25, 腕力:350, 体力:350,
    速さ:100, 器用:100, 物理クリ倍率:1, 防御効率:8})
  assert.deepEqual(base.percent, {腕力:10, 体力:10, 速さ:10, 器用:10, 防御力:20, ガード値:50, クリ耐性:-50})
  assert(t.setLowHp(true))
  const saved = t.snapshot()
  assert.equal(t.spent, 74)
  assert.equal(t.dps().skillTotal.toFixed(1), '295.8')
  assert.deepEqual(t.bonuses(), {
    flat:{...base.flat, 攻撃力:360, 防御力:1120, ガード効果:30},
    percent:{...base.percent, 攻撃力:10}
  })
  t.undo()
  assert(!t.lowHp)
  assert.deepEqual(t.bonuses(), base)
  assert(t.apply(saved))
  assert(t.lowHp)
  assert(t.change(node('strike'), -1))
  assert(t.lowHp)
  assert(!t.valid({levels:{}, lowHp:'false'}))
})

test('シーフとファイターで履歴と保存データを分離', () => {
  const a = new SkillTree(thief), b = new SkillTree(fighter)
  assert(a.change(a.byId.get('feint'), 1))
  assert(!a.setLowHp(true))
  up(b, 'slash')
  b.setLowHp(true)
  assert(!a.apply(b.snapshot()))
  assert(!b.apply(a.snapshot()))
  assert.deepEqual(a.snapshot(), {levels:{feint:1}})
  b.undo()
  a.reset()
  assert.deepEqual(b.snapshot(), {levels:{slash:1}, lowHp:false})
  a.undo()
  assert.equal(a.dps().skillTotal, 20)
  assert.equal(b.dps().skillTotal, 25)
})

