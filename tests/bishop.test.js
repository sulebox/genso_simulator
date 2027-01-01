const { test } = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree.js')
const bishop = require('../jobs/bishop.js')

const node = id => bishop.nodes.find(n => n.id === id)
const detail = (id, level) => SkillTree.details(node(id), level)
function up(t, id, count = 1) {
  for (let i = 0; i < count; i++) assert(t.change(node(id),1),id)
}

test('ビショップの5系統は未取得で始まり、全マスの各レベルをプレビューできる', () => {
  const t = new SkillTree(bishop)
  const branches = [
    ['healing','inheritMp','selfRecover','wideHeal','flashHeal','wind'],
    ['spirit','spiritLeft','inheritSpirit','revive'],
    ['intellect','holyArrow','intellectLeft','cage','divineArrow'],
    ['hp','protection','mp','vitalGuard'],
    ['cureSilence','inheritInt']
  ]
  assert.equal(t.nodes.length,21)
  assert.equal(t.nodes.filter(n => n.stat).length,9)
  assert.equal(t.nodes.filter(n => n.inherited).length,3)
  for (const path of branches) assert.deepEqual(t.path(node(path.at(-1))).map(n => n.id),path)
  for (const n of t.nodes) {
    assert.equal(t.level(n),0)
    for (let i = 1; i <= n.max; i++) {
      const d = detail(n.id,i)
      assert(d.effect && d.name && d.type,n.id)
      if (n.stat) continue
      assert.equal(d.name,i === 5 ? n.finalName : n.name)
      assert(d.mp > 0 && d.cooldown >= 0 && d.cast >= 0,n.id)
    }
  }
  assert.equal(t.spent,0)
  assert.equal(t.dps().skillTotal,0)
})

test('蘇生の解放は精神3マス込みで4 SP。回復魔法や攻撃魔法は飛ばせない', () => {
  const t = new SkillTree(bishop)
  assert.equal(t.raisePlan(node('revive')).cost,4)
  assert.equal(t.raisePlan(node('divineArrow')),null)
  assert.equal(t.raisePlan(node('wind')),null)
  up(t,'revive')
  assert.equal(t.spent,4)
  assert.deepEqual(t.bonuses().flat,{精神:120})
  assert(!t.change(node('inheritSpirit'),-1))
  up(t,'revive',3)
  assert.match(detail('revive',4).effect,/25%/)
  assert.deepEqual(t.bonuses().flat,{精神:120})
  up(t,'revive')
  assert.equal(detail('revive',5).type,'自動蘇生')
  assert.equal(detail('revive',5).cooldown,30)
  assert(t.removeBranch(node('spirit')))
  assert.equal(t.spent,0)
  t.undo()
  assert.equal(t.spent,8)
})

test('回復の値と回数、セルフリカバーのMP回復、再生の風の最大HP補正', () => {
  for (const [id,recovery] of [
    ['healing',[2,4,6,8,12]], ['wideHeal',[2,4,6,8,11]], ['flashHeal',[5,7,9,11,14]],
    ['selfRecover',[1,2,3,4,'最大MPの3%']], ['wind',[1,2,3,4,5]]
  ]) assert.deepEqual([1,2,3,4,5].map(lv => detail(id,lv).recovery),recovery)
  assert.deepEqual([1,2,3,4,5].map(lv => detail('selfRecover',lv).recoveryTicks),[3,4,5,6,5])
  assert.deepEqual([1,2,3,4,5].map(lv => detail('wind',lv).recoveryTicks),[10,12,14,16,10])
  assert.equal(detail('selfRecover',5).cooldown,60)
  for (let lv = 1; lv <= 5; lv++) {
    const d = detail('flashHeal',lv)
    assert.deepEqual([d.cast,d.cooldown], lv === 5 ? [5,0] : [0,30])
  }
  const t = new SkillTree(bishop)
  for (const id of ['healing','selfRecover','wideHeal','flashHeal']) up(t,id)
  up(t,'wind',4)
  assert.equal(t.spent,9)
  assert.deepEqual(t.bonuses().flat,{最大MP:40})
  up(t,'wind')
  assert.deepEqual(t.bonuses(),{flat:{最大MP:40,最大HP:200},percent:{最大HP:10}})
  assert.deepEqual(t.dps().skills,[])
  assert(t.change(node('wind'),-1))
  assert.deepEqual(t.bonuses(),{flat:{最大MP:40},percent:{}})
})

test('Lv.5で防御力補正を外し、完全な沈黙耐性は数値に足さない', () => {
  const t = new SkillTree(bishop)
  up(t,'protection')
  up(t,'vitalGuard',4)
  assert.deepEqual(t.bonuses(),{flat:{最大HP:40,最大MP:40},percent:{最大HP:25,防御力:30}})
  up(t,'protection',3)
  up(t,'cureSilence',4)
  assert.deepEqual(t.bonuses().flat,{最大HP:40,最大MP:40,毒耐性:30,沈黙耐性:130,麻痺耐性:30})
  up(t,'vitalGuard')
  assert.deepEqual(t.bonuses().percent,{最大HP:30,防御力:5})
  up(t,'protection')
  up(t,'cureSilence')
  assert.deepEqual(t.bonuses(),{flat:{最大HP:40,最大MP:40,毒耐性:60,沈黙耐性:60,麻痺耐性:60},percent:{最大HP:30}})
  assert.match(t.statEffects().find(e => e.node.id === 'cureSilence').note,/完全/)
})

test('ビショップの攻撃魔法3種の威力、詠唱、再使用を全レベルで確認', () => {
  for (const [id,power,cast,cooldown] of [
    ['holyArrow',[283,340,408,490,569],[3,3.2,3.4,3.6,0],[0,0,0,0,15]],
    ['divineArrow',[598,718,862,1034,1255],[4,4.4,4.8,5.2,6],[0,0,0,0,0]],
    ['cage',[735,882,882,1059,1270],[2,2,2,2,4],[38,38,30,30,30]]
  ]) {
    for (let i = 0; i < 5; i++) {
      const d = detail(id,i+1)
      assert.deepEqual([d.power,d.magicPower,d.cast,d.cooldown],[power[i],power[i],cast[i],cooldown[i]])
      assert.equal(d.dps,(power[i]/(cast[i]+cooldown[i])).toFixed(1))
    }
  }
})

test('連発は1種。檻は参考値のみで、ブラッドアローは詠唱なしとして加算する', () => {
  const t = new SkillTree(bishop)
  up(t,'holyArrow',4)
  assert.equal(t.dps().skillTotal,490/3.6)
  up(t,'holyArrow')
  assert.equal(t.dps().bestCast,null)
  assert.equal(t.dps().skillTotal,569/15)
  assert(t.change(node('holyArrow'),-1))
  up(t,'cage',5)
  assert.equal(t.dps().skillTotal,490/3.6)
  up(t,'divineArrow')
  assert.equal(t.dps().bestCast.name,'ディバインアロー')
  assert.equal(t.dps().skillTotal,598/4)
  const plan = t.raisePlan(node('holyArrow'))
  assert.equal(t.dps(plan.levels).skillTotal,598/4 + 569/15)
  assert.equal(t.level(node('holyArrow')),4)
  up(t,'holyArrow')
  assert.equal(t.dps().instants[0].name,'破戒 ブラッドアロー')
  assert(t.setWaitForCast(true))
  assert.equal(t.dps().instants[0].useInterval,16)
  assert.equal(t.dps().skillTotal,598/4 + 569/16)
})

test('ビショップ全69 SPの集計、詠唱の合間の試算と保存・復元', () => {
  const t = new SkillTree(bishop)
  for (const n of t.nodes) up(t,n.id,n.max)
  assert.equal(t.spent,69)
  assert.deepEqual(t.bonuses(),{
    flat:{最大HP:240,最大MP:80,知力:230,精神:120,毒耐性:60,沈黙耐性:60,麻痺耐性:60},
    percent:{最大HP:40}
  })
  assert.equal(t.dps().skillTotal.toFixed(1),'247.1')
  assert(t.setWaitForCast(true))
  const saved = JSON.parse(JSON.stringify(t.snapshot()))
  t.reset()
  assert.equal(t.spent,0)
  assert(t.apply(saved))
  assert.equal(t.spent,69)
  assert.equal(t.dps().bestCast.name,'破戒 コラプトアロー')
  assert.equal(t.dps().instants[0].useInterval,18)
  assert.equal(t.dps().skillTotal.toFixed(1),'240.8')
  assert.equal(new SkillTree(require('../jobs/wizard.js')).waitForCast,false)
})
