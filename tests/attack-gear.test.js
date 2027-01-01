const {test} = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree')
const AttackGear = require('../attack-gear')
const thief = require('../jobs/thief')
const saber = require('../jobs/dragSaber')

const gear = {weapon:'10000000887', left:'10000000946', costume:'SR'}
const build = {levels:{feint:1}, attackSpeed:358, attackGear:gear}

test('マーダートラップとグリーダーロックとSRの固有値を合計し、上昇分を差し引きで求める', () => {
  const t = new SkillTree(thief)
  assert(t.importStats({attackSpeed:358}))
  assert.equal(t.dps().attackInterval,null)
  assert(t.setAttackGear('weapon',gear.weapon))
  assert.equal(t.dps().attackSpeeds.baseAttackSpeed,239)
  assert(t.setAttackGear('left',gear.left))
  assert.equal(t.dps().attackSpeeds.baseAttackSpeed,248)
  assert(t.setAttackGear('costume','SR'))
  assert.deepEqual(t.dps().attackSpeeds,{attackSpeed:358,baseAttackSpeed:278,rightAttackSpeed:80})
  assert.equal(t.dps().attackInterval.toFixed(3),'1.233')
  assert.equal(t.dps().normalDps.toFixed(1),'81.1')
  assert.equal(t.dpsForBuild(t.raisePlan(t.byId.get('feint'))).combinedDps.toFixed(1),'101.1')
  assert(t.setAttackSpeed(458))
  assert.equal(t.dps().attackSpeeds.rightAttackSpeed,180)
  assert.equal(t.dps().attackInterval.toFixed(3),'0.793')
  assert.equal(t.dps().normalDps.toFixed(1),'126.1')
  assert.equal(AttackGear.summary(t.attackGear),'マーダートラップ・グリーダーロック・オシャレSR')
})

test('装備選択後のスクショ読込で合計が基礎を下回るときも装備を保持し、通常攻撃だけ除外する', () => {
  const t = new SkillTree(thief)
  assert(t.apply(build))
  assert(t.importStats({attackSpeed:240,castSpeed:114,cooldownSpeed:108}))
  assert.deepEqual(t.attackGear,gear)
  assert.deepEqual(t.dps().attackSpeeds,{attackSpeed:240,baseAttackSpeed:278,rightAttackSpeed:null})
  assert.equal(t.dps().attackInterval,null)
  assert.equal(t.dps().combinedDps,t.dps().skillTotal)
  assert.equal(t.dps().combinedDps.toFixed(1),'21.6')
  assert(t.importStats({attackSpeed:458}))
  assert.equal(t.dps().attackSpeeds.rightAttackSpeed,180)
  t.undo()
  assert.equal(t.dps().normalDps,0)
  t.undo()
  assert.deepEqual(t.snapshot(),build)
})

test('セイバーの左右、職業ごとの装備制限、ステータスなしの入力、保存・復元', () => {
  const t = new SkillTree(saber)
  assert(!t.setAttackGear('left',gear.left))
  assert(!t.setAttackGear('weapon',gear.weapon))
  assert(t.setAttackGear('weapon','10000000983'))
  for (const [left, base] of [['10000000984',124],['10000000995',127],['10000001020',129]]) {
    assert(t.setAttackGear('left',left))
    assert.equal(t.dps().attackSpeeds.baseAttackSpeed,base)
    assert.equal(t.dps().attackInterval,null)
  }
  assert(t.importStats({attackSpeed:200}))
  const saved = JSON.parse(JSON.stringify(t.snapshot()))
  assert(!('baseAttackSpeed' in saved || 'rightAttackSpeed' in saved))
  assert(t.clearAttackSpeeds())
  assert.equal(t.attackGear,null)
  t.undo()
  assert.deepEqual(t.snapshot(),saved)
  const copy = new SkillTree(saber)
  assert(copy.apply(saved))
  assert.equal(copy.dps().attackSpeeds.rightAttackSpeed,71)
  assert(!new SkillTree(thief).apply(saved))
  assert(copy.setAttackGear('left','none'))
  assert.equal(copy.dps().attackSpeeds.rightAttackSpeed,135)
  assert.deepEqual(t.snapshot(),saved)
})

test('「なし」と空欄を区別し、手入力とレアリティの変更を反映する', () => {
  const t = new SkillTree(thief)
  assert(t.setAttackSpeed(358))
  for (const [choice, speed] of [['N',10],['R',20],['SR',30],['LR',50],['none',0],[35,35]]) {
    assert(t.setAttackGear('costume',choice))
    assert.equal(t.dps().attackSpeeds.baseAttackSpeed,null)
    assert.equal(AttackGear.speed('costume',choice),speed)
  }
  assert(t.setAttackGear('weapon','none'))
  assert.equal(t.dps().attackSpeeds.baseAttackSpeed,35)
  assert(t.setAttackGear('weapon',2))
  const checkpoint = t.history.at(-1)
  assert(t.setAttackGear('weapon',20,checkpoint))
  assert(t.setAttackGear('weapon',204,checkpoint))
  assert.equal(t.dps().attackSpeeds.baseAttackSpeed,239)
  assert(t.setAttackGear('left',10))
  assert.equal(t.dps().attackSpeeds.baseAttackSpeed,249)
  t.undo()
  t.undo()
  assert.equal(t.attackGear.weapon,'none')
  assert(t.setAttackGear('costume',null))
  assert.equal(t.dps().attackInterval,null)
  assert(t.setAttackGear('costume','none'))
  assert.equal(t.dps().attackSpeeds.rightAttackSpeed,358)
})

test('旧保存の基礎を手入力で引き継ぎ、合計の変更や装備の追加後も二重に加算しない', () => {
  const t = new SkillTree(thief)
  for (const pair of [{baseAttackSpeed:239,rightAttackSpeed:119},{baseAttackSpeed:239,attackSpeed:358},
    {rightAttackSpeed:119,attackSpeed:358}]) {
    const old = {levels:{},...pair}
    assert(t.apply(old))
    assert.deepEqual(t.attackEquipment,{weapon:239,left:'none',costume:'none'})
    assert(t.setAttackSpeed(null))
    assert.equal(t.dps().attackInterval,null)
    t.undo()
    assert(t.setAttackSpeed(458))
    assert.equal(t.dps().attackSpeeds.rightAttackSpeed,219)
    t.undo()
    assert(t.setAttackGear('costume','LR'))
    assert.equal(t.dps().attackSpeeds.rightAttackSpeed,69)
    assert.equal(t.dps().attackSpeeds.baseAttackSpeed,289)
    t.undo()
    assert.deepEqual(t.snapshot(),old)
  }
  assert(t.apply({levels:{},attackSpeed:0}))
  assert(t.importStats({attackSpeed:358}))
  assert.equal(t.dps().attackInterval,null)
})

test('装備の不正値、旧内訳との混在を拒否し、合計基礎が500以上なら計算しない', () => {
  const t = new SkillTree(thief)
  for (const invalid of [null,{},[],{...gear,left:undefined},{...gear,weapon:gear.left},
    {...gear,costume:'__proto__'},{...gear,weapon:'missing'}]) {
    assert(!t.apply({...build,attackGear:invalid}))
  }
  for (const value of [-1,500,'30',1.5,NaN,Infinity,true,[],{}]) {
    for (const slot of AttackGear.slots) assert(!t.setAttackGear(slot,value))
  }
  assert(!t.apply({...build,baseAttackSpeed:278}))
  assert(!t.apply({...build,rightAttackSpeed:80}))
  assert(t.apply({...build,attackGear:{weapon:450,left:'none',costume:'LR'},attackSpeed:600}))
  assert.equal(t.dps().attackInterval,null)
  assert.equal(t.dps().combinedDps,20)
})
