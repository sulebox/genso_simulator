const { test } = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree.js')
const warlock = require('../jobs/warlock.js')

const node = id => warlock.nodes.find(n => n.id === id)
const detail = (id, level, stealth = false) => SkillTree.details(node(id), level, false, false, stealth)
function up(t, id, count = 1) {
  for (let i = 0; i < count; i++) assert(t.change(node(id),1),id)
}

test('ウォーロックは未取得で始まり、4方向の全マスを解放前から確認できる', () => {
  const t = new SkillTree(warlock)
  assert.equal(t.nodes.length,21)
  assert.equal(t.nodes.filter(n => n.max === 5).length,12)
  assert.equal(t.nodes.filter(n => n.inherited).length,3)
  for (const path of [
    ['drain','megaDrain','gigaDrain'], ['drain','megaDrain','inheritSpirit'],
    ['mp','iceBreath','iceBlaze'], ['mp','iceBreath','inheritMp'], ['mp','iceBreath','thunder'],
    ['intellect','gospel','cloak'], ['intellect','gospel','intellectLeft'], ['intellect','gospel','inheritInt'],
    ['spirit','armor','dream','mpLower','hp'], ['spirit','armor','dream','sword','arms']
  ]) assert.deepEqual(t.path(node(path.at(-1))).map(n => n.id),path)
  for (const n of t.nodes) {
    assert.equal(t.level(n),0)
    for (let i=1; i<=n.max; i++) {
      const d = detail(n.id,i)
      assert(d.type && d.name && d.effect,n.id)
      if (n.stat) continue
      assert.equal(d.name,i === 5 ? n.finalName : n.name)
      assert(d.mp > 0 && d.cast >= 0 && d.cooldown >= 0)
    }
  }
  assert.equal(t.spent,0)
  assert.equal(t.dps().skillTotal,0)
})

test('能力だけを通る経路は一括取得でき、途中のスキルは飛ばせない', () => {
  const t = new SkillTree(warlock)
  assert.equal(t.raisePlan(node('megaDrain')),null)
  assert(!t.change(node('thunder'),1))
  for (const [skill,stat] of [['iceBreath','mp'],['gospel','intellect'],['armor','spirit']]) {
    assert.equal(t.raisePlan(node(skill)).cost,2)
    up(t,skill)
    assert.deepEqual(t.levels,{[stat]:1,[skill]:1})
    t.undo()
    assert.equal(t.spent,0)
  }
  up(t,'armor')
  up(t,'dream')
  up(t,'hp')
  up(t,'sword')
  up(t,'arms')
  assert.equal(t.spent,7)
  assert.equal(t.level(node('mpLower')),1)
  assert(!t.change(node('dream'),-1))
  assert(t.removeBranch(node('dream')))
  assert.deepEqual(t.levels,{spirit:1,armor:1})
  t.undo()
  assert.equal(t.spent,7)
})

test('威力修正表の吸収魔法3種とサンダーブレイクを全レベルで照合', () => {
  for (const [id,power,cast,cooldown] of [
    ['drain',[175,216,223,277,332],[2,2,2,2,5],[5,5,5,5,20]],
    ['megaDrain',[320,396,407,507,1117],[2,2,2,2,5.5],[5,5,5,5,0]],
    ['gigaDrain',[530,655,674,840,1009],[3,3,3,3,5],[19,19,15,15,15]],
    ['thunder',[340,350,440,457,1096],[0,0,0,0,0],[40,32,32,25,25]]
  ]) {
    for (let i=0; i<5; i++) {
      const d = detail(id,i+1)
      assert.deepEqual([d.power,d.magicPower,d.cast,d.cooldown],[power[i],power[i],cast[i],cooldown[i]])
      assert.equal(d.dps,(power[i]/(cast[i]+cooldown[i])).toFixed(1))
      assert.equal(d.extraRecovery,0)
      assert.equal(detail(id,i+1,true).extraRecovery,id === 'thunder' ? 0 : 3)
    }
  }
  assert.equal(detail('thunder',5).hits,2)
  assert.match(detail('drain',5).effect,/1%分のMP/)
  assert.match(detail('gigaDrain',5).effect,/9%分のHP/)
})

test('氷と毒は全段の基礎威力を別記し、コラプスの2種は終了時ダメージなし', () => {
  for (const [id,totals] of [
    ['iceBreath',[42*6,53*6,54*8,68*8,74*8]],
    ['iceBlaze',[80*7,99*7,102*9,128*9,(132+154)*5]],
    ['armor',[60,68,80,94,0]], ['sword',[80,91,107,125,0]], ['arms',[128,146,171,200,235]]
  ]) assert.deepEqual(totals.map((_,i) => detail(id,i+1).delayed),totals)
  assert.match(detail('iceBlaze',5).effect,/水属性の威力132と物理属性の威力154/)
  assert.equal(detail('armor',5).type,'弱体化')
  assert.equal(detail('sword',5).type,'弱体化')
  assert.equal(detail('arms',5).type,'毒')
  assert.equal(detail('arms',5).cast,5)
  const t = new SkillTree(warlock)
  for (const id of ['iceBreath','iceBlaze','armor','dream','sword','arms']) up(t,id,5)
  assert.equal(t.dps().skillTotal,0)
  assert.deepEqual(t.bonuses(),{flat:{最大MP:40,精神:40},percent:{}})
})

test('ドレインごとの追加回復を選んでも、他の回復量や死神の衣の魔法威力は変わらない', () => {
  const t = new SkillTree(warlock)
  up(t,'gospel')
  up(t,'cloak')
  up(t,'drain')
  up(t,'megaDrain',5)
  const dps = t.dps().skillTotal
  assert(t.setSkillStealth('megaDrain',true))
  assert.equal(t.dps().skillTotal,dps)
  assert.equal(t.details(node('megaDrain'),5).extraRecovery,3)
  assert.equal(t.details(node('drain'),1).extraRecovery,0)
  assert(t.setSkillStealth('cloak',true))
  assert.equal(t.dps().skillTotal.toFixed(2),(dps*1.3).toFixed(2))
  assert.equal(t.details(node('drain'),1).extraRecovery,0)
  assert(!SkillTree.supportsStealth(node('gospel'),5))
})

test('闇の福音の隠密ボーナスはLv.4まで。死神の衣は隠密時だけ魔法威力が上がる', () => {
  const t = new SkillTree(warlock)
  up(t,'gospel',4)
  up(t,'cloak')
  up(t,'iceBreath')
  up(t,'thunder')
  assert.deepEqual(t.bonuses().flat,{知力:170,精神:130,最大HP:200,防御力:200,闇耐性:20,最大MP:40})
  assert.equal(t.dps().skillTotal,8.5)
  assert(t.setSkillStealth('gospel',true))
  assert.equal(t.dps().skillTotal,8.5)
  assert(t.setSkillStealth('cloak',true))
  assert.equal(t.bonuses().flat.知力,190)
  assert.equal(t.bonuses().flat.精神,150)
  assert.deepEqual(t.bonuses().percent,{最大HP:10,魔法威力:30})
  assert.equal(t.dps().skillTotal,8.5*1.3)
  up(t,'gospel')
  up(t,'cloak',3)
  assert.equal(t.bonuses().flat.知力,170)
  assert.deepEqual(t.bonuses().percent,{魔法威力:30})
  const plan = t.raisePlan(node('cloak'))
  assert.equal(t.dps(plan.levels).skillTotal,8.5*1.5)
  assert.equal(t.level(node('cloak')),4)
  up(t,'cloak')
  assert.equal(t.bonuses().flat.防御力,500)
  assert.match(t.statEffects().find(e => e.node.id === 'cloak').note,/70%/)
  t.setSkillStealth('cloak',false)
  assert.deepEqual(t.bonuses().percent,{})
  assert.equal(t.dps().skillTotal,8.5)
})

test('生命枯渇だけを連発し、双雷爆は25秒か詠唱の合間の27.5秒ごとに2撃', () => {
  const t = new SkillTree(warlock)
  up(t,'drain',5)
  up(t,'megaDrain',4)
  up(t,'gigaDrain',5)
  assert.equal(t.dps().bestCast,null)
  assert.equal(t.dps().skillTotal,0)
  assert.equal(t.dps().skills.length,3)
  up(t,'iceBreath')
  up(t,'thunder',5)
  assert.equal(t.dps().skillTotal,1096/25)
  const plan = t.raisePlan(node('megaDrain'))
  assert.equal(t.dps(plan.levels).skillTotal,1117/5.5 + 1096/25)
  up(t,'megaDrain')
  assert.equal(t.dps().bestCast.name,'生命枯渇')
  assert.equal(t.dps().skillTotal.toFixed(1),'246.9')
  assert(t.setWaitForCast(true))
  assert.equal(t.dps().instants[0].useInterval,27.5)
  assert.equal(t.dps().skillTotal.toFixed(1),'242.9')
  assert(t.change(node('megaDrain'),-1))
  assert.equal(t.dps().instants[0].useInterval,25)
})

test('ウォーロックの全69 SP、隠密と詠唱条件の保存・読込・取り消し', () => {
  const t = new SkillTree(warlock)
  for (const n of t.nodes) up(t,n.id,n.max)
  assert.equal(t.spent,69)
  assert.deepEqual(t.bonuses().flat,{知力:360,精神:210,最大HP:240,最大MP:120,防御力:500,闇耐性:70})
  const normal = t.snapshot()
  t.setSkillStealth('cloak',true)
  assert.equal(t.dps().skillTotal.toFixed(1),'370.4')
  t.setWaitForCast(true)
  const saved = JSON.parse(JSON.stringify(t.snapshot()))
  assert.equal(t.dpsForBuild(normal).skillTotal.toFixed(1),'246.9')
  const restored = new SkillTree(warlock)
  assert(restored.apply(saved))
  assert.equal(restored.dps().skillTotal.toFixed(1),'364.4')
  assert.equal(restored.spent,69)
  assert.deepEqual(restored.bonuses().percent,{魔法威力:50})
  assert(restored.removeBranch(node('intellect')))
  assert.equal(restored.spent,56)
  assert.equal(restored.dps().skillTotal.toFixed(1),'242.9')
  restored.undo()
  assert.deepEqual(restored.snapshot(),saved)
  assert(!restored.valid({...saved,stealth:1}))
  assert(!restored.valid({...saved,waitForCast:'on'}))
})
