const { test } = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree.js')
const lancer = require('../jobs/dragLancer.js')
const saber = require('../jobs/dragSaber.js')
const buster = require('../jobs/dragBuster.js')

const close = (a,b) => assert(Math.abs(a-b) < 1e-8, a + ' ≠ ' + b)
const skill = (t,id) => t.dps().skills.find(row => row.node.id === id)
function raise(t,id,lv=1) {
  const n = t.byId.get(id)
  while (t.level(n) < lv) assert(t.change(n,1),id)
}
function complete(job) {
  const t = new SkillTree(job)
  for (const n of t.nodes) raise(t,n.id,n.max)
  return t
}
for (const [job,skills,sp,entry,auto] of [
  [lancer,14,79,'groundBreak',['attack','attackLeft']],
  [saber,11,64,'blood',['hp','inheritHp']],
  [buster,15,84,'magiBreath',['mp']]
]) {
  test(job.name + 'の起点、自動解放、取り消し、未取得の全レベルの閲覧', () => {
    const t = new SkillTree(job)
    assert.equal(t.spent,0)
    assert.equal(t.dps().skillTotal,0)
    assert.equal(t.nodes.length,skills+9)
    for (const n of t.nodes) {
      assert.equal(t.level(n),0)
      if (n.stat) assert.equal(n.max,1)
      else {
        assert.equal(n.max,5)
        assert(n.finalName && n.finalName !== n.name)
      }
      assert.equal(job.narrow[n.id].length,2)
      for (let level = 1; level <= n.max; level++) {
        const d = SkillTree.details(n,level)
        assert.equal(d.name,level === 5 ? n.finalName : n.name)
        assert(d.effect && !/undefined|NaN/.test(d.effect),n.id)
        if (n.stat) continue
        assert([d.mp,d.cooldown,d.cast].every(Number.isFinite),n.id)
        if (n.power && (n.id !== 'freeze' || level === 5)) assert(d.power>0 && d.interval>0 && d.power>=d.magicPower)
      }
    }
    const target = t.byId.get(entry)
    assert.deepEqual(t.raisePlan(target).via.map(n=>n.id),auto)
    raise(t,entry)
    assert.equal(t.spent,auto.length+1)
    assert(!t.canLower(t.byId.get(auto[0])))
    t.undo()
    assert.equal(t.spent,0)
  })
  test(job.name + 'を全取得して条件ごと保存し、ほかの職業に影響せず復元できる', () => {
    const t = complete(job)
    assert.equal(t.spent,sp)
    assert(t.nodes.every(n=>!t.canRaise(n)))
    if (job.hpCondition) assert(t.setLowHp(true))
    else assert(t.setWaitForCast(true))
    if (t.stances.length) assert(t.setStance(t.stances[0].id))
    const saved = JSON.parse(JSON.stringify(t.snapshot()))
    const expected = t.dps().skillTotal
    t.reset()
    assert.equal(t.spent,0)
    assert.equal(t.dps().skillTotal,0)
    close(t.dpsForBuild(saved).skillTotal,expected)
    t.undo()
    assert.deepEqual(t.snapshot(),saved)
    const copy = new SkillTree(job)
    assert(copy.apply(saved))
    close(copy.dps().skillTotal,expected)
    assert.deepEqual(copy.bonuses(),t.bonuses())
    assert(!copy.valid({...saved,stance:'not-a-stance'}))
    for (const other of [lancer,saber,buster].filter(j=>j!==job)) assert(!new SkillTree(other).valid(saved))
  })
}

test('竜職の消費MPと再使用時間は各レベルのゲーム画面の値を使う', () => {
  for (const [job,id,mp,cd] of [
    [lancer,'overstrike',[36,42,45,49,52],[1,1,1,1,0]],
    [lancer,'sonic',[27,32,38,43,43],[20,18,16,14,12]],
    [lancer,'blaze',[28,33,39,44,44],[20,18,16,14,12]],
    [saber,'blood',[44,49,49,53,62],[60,60,60,60,60]],
    [buster,'frostBullet',[11,13,13,17,18],[6,6,6,6,16]],
    [buster,'voltecBullet',[13,15,15,17,20],[6,6,6,6,16]],
    [buster,'frostBuster',[40,47,47,53,60],[4.5,4.7,4.9,5.1,20]],
    [buster,'voltecBuster',[53,60,60,66,74],[4.5,4.7,4.9,5.1,20]],
    [buster,'chaos',[66,77,77,88,110],[6,5,4,3,0]],
    [buster,'vital',[14,18,22,24,26],[4,5,6,7,10]]
  ]) {
    const node = job.nodes.find(n => n.id === id)
    for (let i = 0; i < 5; i++) {
      const d = SkillTree.details(node,i+1)
      assert.deepEqual([d.mp,d.cooldown],[mp[i],cd[i]],id+' Lv.'+(i+1))
    }
  }
})

test('セイバーのHP消費は割合。血の誓いはLv.4まで器用を上げる', () => {
  const t = new SkillTree(saber)
  for (const [id,hp] of [['dance',[1,2,2,2,3]],['strike',[1,1,2,2,3]],['frenzy',[2,2,2,2,4]]]) {
    const n = t.byId.get(id)
    assert.deepEqual(hp.map((_,i) => t.details(n,i+1).hpCostPercent),hp)
  }
  for (let lv = 1; lv <= 5; lv++) {
    raise(t,'oath',lv)
    assert.equal(t.bonuses().flat.器用,[200,250,250,300,undefined][lv-1])
  }
  assert.match(t.details(t.byId.get('blood'),5).effect,/最大MPの1%/)
  assert.match(t.details(t.byId.get('impact'),5).effect,/最大HPの20%/)
})

test('フリーズブレスはLv.5だけ即時の水属性魔法を加算し、銃の共有枠を使わない', () => {
  const t = new SkillTree(buster)
  raise(t,'vital')
  raise(t,'frostBullet')
  for (let lv = 1; lv <= 4; lv++) {
    raise(t,'freeze',lv)
    assert.equal(t.details(t.byId.get('freeze'),lv).power,0)
    assert.equal(skill(t,'freeze'),undefined)
    close(t.dps().skillTotal,137/6)
  }
  const plan = t.raisePlan(t.byId.get('freeze'))
  close(t.dpsForBuild(plan).skillTotal,137/6+25)
  raise(t,'freeze',5)
  assert.equal(t.dps().sharedGun.node.id,'frostBullet')
  close(t.dps().skillTotal,137/6+25)
})

test('ランサーの物理・魔法・防御力を分けて補正し、連発は最も高い一撃を選ぶ', () => {
  const t = complete(lancer)
  assert.equal(t.stance,'stance')
  assert.equal(t.dps().bestCast.name,'砕地衝')
  close(t.dps().bestCast.value,150)
  close(skill(t,'groundBreak').value,464/15)
  close(skill(t,'tornado').value,(100*.6+100)/10)
  close(skill(t,'wind').value,(300*.6+317)/12)
  assert.equal(t.bonuses().flat.最大HP,420)
  assert.equal(t.bonuses().flat.防御効率,7)
  assert(t.setStance('rage'))
  assert.equal(t.bonuses().flat.防御効率,undefined)
  assert.deepEqual(t.bonuses().percent,{攻撃力:10,防御力:-40,魔法威力:15})
  assert.equal(t.dps().bestCast.name,'拝光邪滅突')
  close(skill(t,'groundCharge').value,90)
  close(skill(t,'tornado').value,(100*1.1+100*.6)/10)
  close(skill(t,'fire').value,(310*1.1+357*1.15)/12)
  close(skill(t,'overstrike').value,900*1.1/7)
  close(skill(t,'chargeBreak').value,1250*1.1/21)
  assert(!skill(t,'chargeBreak').repeatable)
  for (const id of ['sonic','blaze']) {
    const hit = skill(t,id)
    assert.deepEqual([hit.power,hit.magicPower,hit.cooldown],[600,0,12])
    close(hit.value,600*1.1/12)
  }
  t.setWaitForCast(true)
  assert.equal(t.dps().instants.find(r=>r.node.id==='wind').useInterval,14)
})

test('ランサーの分岐解除とLv.5のプレビューでも強化の適用先が一致する', () => {
  const t = new SkillTree(lancer)
  raise(t,'tusk')
  raise(t,'rage',4)
  raise(t,'stance')
  raise(t,'wind')
  const plan = t.raisePlan(t.byId.get('rage'))
  assert.equal(plan.stance,'rage')
  assert.equal(t.stance,'stance')
  const forecast = t.dpsForBuild(plan).skillTotal
  assert(t.change(t.byId.get('rage'),1))
  close(t.dps().skillTotal,forecast)
  assert(t.removeBranch(t.byId.get('hp')))
  assert.equal(t.spent,1)
  assert.equal(t.stance,null)
  t.undo()
  assert.equal(t.stance,'rage')
})

test('セイバーの修正後威力は物理1撃と魔法4〜5撃。突攻のみHP消費', () => {
  for (const [id,phys,magic,hits,hp] of [
    ['flameCut',[150,220,240,260,325],[113,124,156,169,169],4,3],
    ['thunderCut',[160,231,252,273,338],[131,144,181,196,196],4,3],
    ['flameSaber',[200,286,312,338,429],[160,176,221,239,276],5,4],
    ['thunderSaber',[200,286,312,338,429],[175,193,241,261,300],5,4]
  ]) {
    const n = saber.nodes.find(n=>n.id===id)
    for(let i=0;i<5;i++) {
      const d = SkillTree.details(n,i+1,true)
      assert.equal(d.hits,hits+1)
      assert.equal(d.magicPower,magic[i]*hits)
      assert.equal(d.power,phys[i]+magic[i]*hits)
      assert.equal(d.hpCostPercent,i===4?hp:0)
      assert.equal(d.mp>0,i<4)
    }
  }
  const t = new SkillTree(saber)
  raise(t,'flameCut',5)
  raise(t,'blood',4)
  close(t.dps().skillTotal,(325*1.3+169*4)/16)
  raise(t,'blood',5)
  close(t.dps().skillTotal,(325+169*4*1.2)/16)
  raise(t,'oath',4)
  assert.equal(t.bonuses().flat.器用,340)
  raise(t,'oath',5)
  assert.equal(t.bonuses().flat.器用,40)
})

test('HP50%未満の追撃は剣の舞、ストライクスリー、狂剣の舞のLv.5のみ', () => {
  const t = complete(saber)
  const initial = t.dps().skillTotal
  t.setLowHp(true)
  for(const [id,hits,perHit] of [['dance',4,169],['strike',6,159],['frenzy',8,150]]) {
    const n = t.byId.get(id)
    assert.equal(SkillTree.details(n,4,true).hits,hits/2)
    assert.equal(SkillTree.details(n,5).hits,hits/2)
    assert.equal(skill(t,id).hits,hits)
    assert.equal(skill(t,id).power,hits*perHit)
    assert.deepEqual(skill(t,id).followUp,{active:true,hits:hits/2,power:hits*perHit/2})
    assert(!t.setSkillStealth(id,true))
  }
  close(t.dps().skillTotal-initial,338/10+477/12+600/10)
})

test('バスターのLv.1〜4は共有の魔導銃を1つだけ採用。詠唱と再使用の合計で比較する', () => {
  const t = new SkillTree(buster)
  raise(t,'frostBullet')
  close(t.dps().skillTotal,137/6)
  raise(t,'voltecBullet')
  close(t.dps().skillTotal,166/6)
  raise(t,'magiBreath')
  assert.equal(t.dps().sharedCast.name,'マギブレス')
  close(t.dps().skillTotal,378/6)
  raise(t,'frostBuster',4)
  raise(t,'voltecBuster',4)
  assert.equal(t.dps().sharedGun.name,'ボルテクバスター')
  close(t.dps().skillTotal,1077/5.5)
  raise(t,'chaos',5)
  assert.equal(t.dps().sharedGun.name,'ボルテクバレット')
  close(t.dps().skillTotal,1597/12+166/6)
  t.setWaitForCast(true)
  close(t.dps().skillTotal,(1597+166)/12)
  raise(t,'voltecBullet',5)
  close(t.dps().skillTotal,(1597+137)/12+315/24)
})

test('Lv.5の魔導銃は独立した再使用で連発魔法と併用し、モータルフリーズの初撃を加算する', () => {
  const t = complete(buster)
  const d = t.dps()
  assert.equal(d.sharedGun,null)
  assert.equal(d.bestCast.name,'エレメントブラスター')
  assert.equal(d.instants.length,8)
  close(d.skillTotal,1597/12+(260+315)/16+(989+1293+864)/20+1102/19+1581/30+200/8)
  const freeze = SkillTree.details(t.byId.get('freeze'),5)
  assert.equal(freeze.type,'魔法攻撃')
  assert.equal(freeze.delayed,undefined)
  assert.deepEqual([freeze.power,freeze.magicPower,freeze.cooldown],[200,200,8])
  assert.equal(SkillTree.details(t.byId.get('vital'),5).recovery,10)
  assert.equal(t.bonuses().flat.詠唱速度,70)
  t.setWaitForCast(true)
  close(t.dps().skillTotal,1597/12+(260+315+989+1293+864+1102)/24+1581/36+200/12)
})

test('バスターの属性盾はLv.5でも1種のみ。HP・攻撃・知力の強化を別に合計', () => {
  const t = complete(buster)
  assert.deepEqual(t.bonuses().percent,{最大HP:30,攻撃力:7})
  assert.equal(t.bonuses().flat.知力,490)
  assert.equal(t.bonuses().flat.精神,90)
  assert.equal(t.bonuses().flat.闇耐性,65)
  assert(t.setStance('wind'))
  assert.equal(t.bonuses().flat.知力,440)
  assert.equal(t.bonuses().flat.速さ,100)
  assert.equal(t.bonuses().flat.闇耐性,undefined)
  assert.equal(t.bonuses().flat.水耐性,80)
  assert(t.setStance('ground'))
  assert.equal(t.bonuses().flat.速さ,undefined)
  assert.equal(t.bonuses().flat.防御力,250)
  assert.equal(t.bonuses().flat.土耐性,80)
})
