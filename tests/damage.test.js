const { test } = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree')
const Inheritance = require('../inheritance')
const thief = require('../jobs/thief')
const assassin = require('../jobs/assassin')

function estimate(tree, id, level) {
  return tree.damage(tree.details(tree.byId.get(id), level))
}

test('通常攻撃は攻速未設定でも威力100。スキルは合計威力を一度だけ換算する', () => {
  const t = new SkillTree(thief)
  assert(t.setDamageStat('attack', 10000))
  assert.deepEqual(t.normalAttack(), { hits:1, normal:1000, critical:null })
  assert(t.setDamageStat('physicalCrit', 250))
  assert.deepEqual(t.normalAttack(), { hits:1, normal:1000, critical:2500 })
  assert.deepEqual(estimate(t,'feint',1), { hits:2, normal:2000, critical:5000 })
  assert.deepEqual(estimate(t,'feint',5), { hits:1, normal:2600, critical:6500 })
  t.setDamageStat('attack', 22968)
  const vital = estimate(t,'vital',1)
  assert.equal(Math.round(vital.normal / vital.hits), 2297)
  assert.equal(Math.round(vital.normal), 6890)
})

test('毒手Lv.4は12月13日更新の魔法威力60を8回。魔法攻撃力・知力に各250を加算し、知力の寄与は5倍', () => {
  const t = new SkillTree(assassin)
  const venom = () => estimate(t,'venom',4)
  assert.match(t.details(t.byId.get('venom'),4).effect, /1秒ごとに威力60の土属性魔法ダメージを8回/)
  t.setDamageStat('magicAttack', 26425)
  assert.deepEqual(venom().missing, ['知力'])
  t.setDamageStat('intellect', 10225)
  t.setDamageStat('magicCrit', 120)
  assert.deepEqual(venom(), { hits:8, normal:14880, critical:17856 })
  assert.equal(venom().normal / venom().hits, 1860)
  t.setDamageStat('intellect', 10226)
  const plusOne = venom().normal
  t.setDamageStat('intellect', 10225)
  t.setDamageStat('magicAttack', 26430)
  assert.equal(venom().normal, plusOne)
  t.setDamageStat('magicAttack', 26685)
  t.setDamageStat('intellect', 10185)
  assert.equal(Math.round(venom().normal / 8), 1861)
  assert.equal(Math.round(venom().normal), 14891)
  assert.equal(estimate(t,'venom',5), null)
})

test('隠密追撃と複合攻撃は各成分に対応するクリ倍率で計算。入力済みの強化は二重に掛けない', () => {
  const t = new SkillTree(assassin)
  const levels = { attackTop:1, flash:1, focus:5 }
  assert(t.apply({ levels, damageStats:{ attack:10000, magicAttack:26425, intellect:10225, magicCrit:300 } }))
  const dps = t.dps().combinedDps
  assert.deepEqual(estimate(t,'flash',1), { hits:2, normal:12400, critical:37200 })
  t.setStealth(true)
  assert.deepEqual(estimate(t,'flash',1), { hits:3, normal:14400, critical:null })
  t.setDamageStat('physicalCrit', 250)
  assert.deepEqual(estimate(t,'flash',1), { hits:3, normal:14400, critical:42200 })
  assert.deepEqual(estimate(t,'flash',5), { hits:3, normal:6120, critical:15300 })
  t.setStealth(false)
  assert.equal(t.dps().combinedDps, dps)
  const guard = new SkillTree(require('../jobs/guardian'))
  assert(estimate(guard,'charge',5).unsupported)
})

test('職業別・継承先のステータスを使う。保存・復元、旧形式、取り消し、リセットに対応', () => {
  const net = new Inheritance([assassin,thief])
  const source = new SkillTree(assassin,net)
  const target = new SkillTree(thief,net)
  assert(source.apply({levels:{sleep:1,dexInner:1,venom:4}, damageStats:{intellect:1}}))
  assert(target.toggleLink('assassin:venom'))
  const stats = { attack:10000, magicAttack:26425, intellect:10225, physicalCrit:250, magicCrit:300 }
  for (const [key,value] of Object.entries(stats)) assert(target.setDamageStat(key,value))
  const saved = JSON.parse(JSON.stringify(target.snapshot()))
  assert.deepEqual(saved.damageStats, stats)
  const poison = target.details(target.equipped[0],1)
  assert.deepEqual(target.damage(poison), { hits:7, normal:2821, critical:8463 })
  target.reset()
  assert.deepEqual(target.damageStats, stats)
  assert(target.apply({levels:{}}))
  assert.deepEqual(target.damageStats, {})
  target.undo()
  assert.deepEqual(target.damageStats, stats)
  assert(net.load(target,saved))
  assert.deepEqual(source.damageStats,{intellect:1})
  assert.deepEqual(target.snapshot(), saved)
})

test('一連の入力は1回で取り消せる。空欄と0を区別し、無効な保存値は受け付けない', () => {
  const t = new SkillTree(thief)
  t.setDamageStat('attack',1)
  t.setDamageStat('attack',10000,t.history.at(-1))
  assert.equal(t.history.length,1)
  t.undo()
  assert.deepEqual(t.snapshot(),{levels:{}})
  assert(t.setDamageStat('attack',0))
  assert.equal(t.normalAttack().normal,0)
  assert(t.setDamageStat('attack',null,t.history.at(-1)))
  assert.equal(t.history.length,0)
  for (const invalid of [null, false, [], {bad:0}, {physicalCrit:0}, {magicCrit:Infinity},
    {attack:-1}, {attack:1.1}, {intellect:NaN}, {magicAttack:'1000'}]) {
    assert.equal(t.apply({levels:{},damageStats:invalid}),false)
  }
})
