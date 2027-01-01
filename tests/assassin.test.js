const { test } = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree.js')
const assassin = require('../jobs/assassin.js')
const node = id => assassin.nodes.find(n => n.id === id)
const detail = (id, lv, stealth = false) => SkillTree.details(node(id), lv, false, false, stealth)
const up = (t, id, count = 1) => {
  for (let i = 0; i < count; i++) assert(t.change(node(id),1),id)
}
const near = (actual, expected) => assert(Math.abs(actual - expected) < 1e-9, actual + ' ≠ ' + expected)

test('アサシンの11スキルと9能力マス。起点は4方向で未解放でも全Lvを参照可能', () => {
  const t = new SkillTree(assassin)
  assert.equal(t.nodes.filter(n => n.max === 5).length,11)
  assert.equal(t.nodes.filter(n => n.stat).length,9)
  assert.equal(t.nodes.filter(n => n.inherited).length,3)
  assert.deepEqual(t.nodes.filter(n => n.parent === 'root').map(n => n.id),['attackTop','sleep','mindBottom','focus'])
  for (const n of t.nodes) {
    for (let i = 1; i <= n.max; i++) {
      const d = detail(n.id,i)
      assert(d.name && d.type && d.effect && !/undefined|NaN/.test(d.effect),n.id)
      if (i === 5) assert.notEqual(d.name,n.name)
      if (!n.stat) assert([d.mp,d.cast,d.cooldown].every(Number.isFinite))
      assert(Number.isFinite(SkillTree.perSecond(d)))
    }
  }
  assert.deepEqual(t.snapshot(),{levels:{},critSpeed:0})
  assert.equal(t.spent,0)
  assert.equal(t.dps().skillTotal,0)
})

test('黒龍閃から影斬りへの途中2マスを自動取得。黒龍滅波と共有する知力は1回分', () => {
  const t = new SkillTree(assassin)
  assert(!t.canRaise(node('wave')))
  assert(!t.canRaise(node('shadow')))
  assert.equal(t.raisePlan(node('flash')).cost,2)
  up(t,'flash')
  assert.deepEqual(t.raisePlan(node('shadow')).via.map(n=>n.id),['mindTop','inheritAttack'])
  up(t,'shadow')
  assert.equal(t.spent,5)
  near(t.dps().skillTotal,400/15+120/25)
  assert.equal(t.raisePlan(node('wave')).cost,1)
  assert.deepEqual(t.bonuses().flat,{攻撃力:80,知力:40})
  t.undo()
  assert.equal(t.spent,2)
  up(t,'wave')
  up(t,'shadow')
  assert.equal(t.spent,6)
  assert(!t.change(node('mindTop'),-1))
  assert(t.removeBranch(node('mindTop')))
  assert.equal(t.spent,2)
  t.undo()
  assert.equal(t.spent,6)
})

test('催眠波から吹き矢、精神集中から死神の眼、中央から継承器用への前提', () => {
  const t = new SkillTree(assassin)
  assert.deepEqual(t.path(node('dart')).map(n=>n.id),['sleep','dexInner','venom','dexOuter','helm','dart'])
  assert.deepEqual(t.path(node('eye')).map(n=>n.id),['focus','attackRight','mastery','cloak','inheritSpeed','eye'])
  up(t,'inheritDex')
  assert.equal(t.spent,2)
  assert.deepEqual(t.bonuses().flat,{知力:40,器用:150})
  up(t,'focus')
  up(t,'mastery')
  assert(!t.canRaise(node('eye')))
  up(t,'cloak')
  assert.equal(t.raisePlan(node('eye')).cost,2)
  up(t,'eye',5)
  assert.equal(t.bonuses().flat.速さ,40)
  assert.equal(t.statEffects().find(e=>e.node.id==='eye').percent.クリ倍率,50)
  assert.equal(t.dps().skillTotal,0)
})

test('死神の眼と死神の殺意はLv別に物理・魔法のクリ値、倍率、持続時間を区別して表示する', () => {
  const t = new SkillTree(assassin)
  for (const id of ['focus','mastery','cloak']) up(t,id)
  for (const [lv,physical,magic,seconds] of [[1,450,250,35],[2,450,250,42],[3,450,450,42],[4,450,450,50],[5,300,300,50]]) {
    const d = detail('eye',lv)
    assert.equal(d.name,lv === 5 ? '死神の殺意' : '死神の眼')
    assert.equal(d.cooldown,60)
    assert(d.effect.includes(seconds+'秒間'))
    assert(d.effect.includes(physical+'%') && d.effect.includes(magic+'%'))
    assert.equal(d.effect.includes('クリ倍率が50%'),lv === 5)
    up(t,'eye')
    const effect = t.statEffects().find(e=>e.node.id==='eye')
    assert.equal(effect.duration,seconds+'秒')
    assert.deepEqual(effect.percent,{物理クリ値:physical,魔法クリ値:magic,...(lv===5 ? {クリ倍率:50} : {})})
    assert.equal(t.bonuses().percent.物理クリ値,physical)
    assert.equal(t.bonuses().percent.魔法クリ値,magic)
  }
})

test('クリ値自体はDPSに掛けず、死神の殺意と皆殺しの誓いは倍率補正を足して物理・魔法・通常攻撃に1回適用', () => {
  const t = new SkillTree(assassin)
  up(t,'flash')
  t.setSkillStealth('flash',true)
  up(t,'focus')
  up(t,'mastery',5)
  up(t,'cloak')
  t.setAttackSpeed(100)
  t.setAttackSpeed(0,null,'rightAttackSpeed')
  const stats = {magicAttack:900,intellect:500,attack:1500,physicalCrit:180,magicCrit:160}
  for (const [key,value] of Object.entries(stats)) assert(t.setDamageStat(key,value))
  const expected = (400 + 260*1.05)/15
  const rawDamage = () => t.damage(t.details(node('flash'),1))
  const before = rawDamage()
  assert(before.critical > before.normal)
  up(t,'eye',4)
  near(t.dps().skillTotal,expected)
  near(t.dps().normalDps,25*1.05)
  const plan = t.raisePlan(node('eye'))
  near(t.dpsForBuild(plan).skillTotal,expected*1.125)
  assert.equal(t.level(node('eye')),4)
  up(t,'eye')
  near(t.dps().skillTotal,expected*1.125)
  near(t.dps().normalDps,25*1.05*1.125)
  const saved = t.snapshot()
  t.setCritSpeed(3000)
  near(t.dps().skillTotal,expected*1.5)
  near(t.dps().normalDps,25*1.05*1.5)
  near(t.dpsForBuild(saved,true).skillTotal,expected*1.125)
  assert.deepEqual(rawDamage(),before)
  assert(t.change(node('eye'),-1))
  near(t.dps().skillTotal,expected*1.375)
  t.undo()
  near(t.dps().skillTotal,expected*1.5)
})

test('黒龍2種は再使用とヒット数をLv別に反映。隠密の物理追撃は魔法分に含めない', () => {
  for (let i=0;i<5;i++) {
    const lv=i+1
    const flash = [200,252,264,346,204][i], wave = [250,315,330,432,480][i]
    const f = detail('flash',lv), w = detail('wave',lv)
    assert.equal(f.type,lv===5?'物理攻撃':'魔法攻撃')
    assert.equal(f.power,flash*2)
    assert.equal(f.interval,[15,15,12,12,9][i])
    assert.equal(w.power, wave*(lv===5?2:3))
    assert.equal(w.interval,[20,20,16,16,16][i])
    const af = detail('flash',lv,true), aw = detail('wave',lv,true)
    assert.equal(af.power,f.power+260)
    assert.equal(af.hits,f.hits+1)
    assert.equal(af.magicPower,lv===5?0:f.power)
    assert.equal(aw.power,w.power+(lv===5 ? 234 : 260))
    assert.equal(aw.magicPower,w.power)
    assert.equal(aw.hits,w.hits+1)
    assert.equal(detail('dart',lv).magicPower,[50,53,110,120,240][i])
    assert.equal(detail('venom',lv).delayed,[91,182,328,480,0][i])
  }
})

test('影斬りは隠密で威力180、大影切断は312の追撃が1回。毒は別集計', () => {
  for (let lv = 1; lv <= 5; lv++) {
    const normal = detail('shadow',lv), hidden = detail('shadow',lv,true)
    const cooldown = [25,25,20,16,20][lv-1]
    assert.equal(normal.power,[120,189,198,216,240][lv-1])
    assert.equal(normal.hits,1)
    assert(!normal.followUp.active)
    assert.equal(hidden.power,[300,369,378,396,552][lv-1])
    assert.equal(hidden.magicPower,0)
    assert.equal(hidden.hits,2)
    assert.equal(hidden.followUp.power,lv === 5 ? 312 : 180)
    assert.match(hidden.effect,lv === 5 ? /威力312/ : /威力180/)
    assert.equal(hidden.cooldown,cooldown)
    near(SkillTree.perSecond(hidden,1.1,1.5),hidden.power * 1.1 / cooldown)
    const p = hidden.poison
    assert.deepEqual([p.perHit,p.hits,p.seconds,p.magicPower],lv < 4 ? [50,6,10,300] : [100,4,3,400])
    assert.deepEqual(normal.poison,p)
  }
})

test('大影切断は隠密オンで基礎DPSが12から27.6へ。クールダウン補正を1回だけ反映', () => {
  const t = new SkillTree(assassin)
  up(t,'flash')
  up(t,'shadow',5)
  const shadow = () => t.dps().skills.find(r=>r.node.id === 'shadow')
  near(shadow().value,12)
  t.setSkillStealth('shadow',true)
  near(shadow().value,27.6)
  t.setSpeeds(150,108)
  near(shadow().value,27.6*1.08)
  t.setSkillStealth('shadow',false)
  near(shadow().value,12*1.08)
})

test('精神集中・魔導眼の全Lvで実機の強化画面と効果、持続時間、MP、解除への強度、詠唱、再使用が一致する', () => {
  const t = new SkillTree(assassin)
  for (const [lv,stat,rate,duration,mp,strength] of [
    [1,'攻撃力',5,'3分20秒',9,1],
    [2,'攻撃力',7,'3分20秒',11,1],
    [3,'攻撃力',10,'5分',11,2],
    [4,'攻撃力',13,'5分',14,2],
    [5,'魔法威力',15,'5分',16,2]
  ]) {
    const d = detail('focus',lv)
    assert.equal(d.name,lv === 5 ? '魔導眼' : '精神集中')
    assert(d.effect.includes(duration) && d.effect.includes(stat+'が'+rate+'%'))
    assert.deepEqual([d.mp,d.strength,d.cast,d.cooldown],[mp,strength,2,10])
    up(t,'focus')
    assert.deepEqual(t.bonuses().percent,{[stat]:rate})
    assert.equal(t.statEffects().find(r=>r.node.id==='focus').duration,duration)
  }
})

test('精神集中の攻撃力補正は物理だけ。Lv.5の魔導眼は魔法威力だけ', () => {
  const t = new SkillTree(assassin)
  up(t,'flash',4)
  up(t,'wave',5)
  t.setSkillStealth('flash',true)
  t.setSkillStealth('wave',true)
  const magic = 692/12 + 960/16, physical = 260/12 + 234/16
  for (const rate of [5,7,10,13]) {
    up(t,'focus')
    near(t.dps().skillTotal, magic + physical*(1+rate/100))
    assert.equal(t.bonuses().percent.攻撃力,rate)
  }
  up(t,'focus')
  near(t.dps().skillTotal, magic*1.15 + physical)
  assert.deepEqual(t.bonuses().percent,{魔法威力:15})
  up(t,'flash')
  near(t.dps().skillTotal, 668/9 + (960*1.15+234)/16)
  t.setSkillStealth('flash',false)
  t.setSkillStealth('wave',false)
  near(t.dps().skillTotal, 408/9 + 960*1.15/16)
})

test('皆殺しの誓いは速さを入力したときだけ物理と魔法にクリティカル補正。条件を保存・復元', () => {
  const t = new SkillTree(assassin)
  up(t,'flash')
  up(t,'shadow')
  up(t,'focus')
  up(t,'mastery',4)
  assert(t.setCritSpeed(3000))
  assert.equal(t.bonuses().flat.器用,250)
  assert.equal(t.bonuses().percent.器用,10)
  const base = 400/15 + 120/25*1.05
  near(t.dps().skillTotal,base)
  up(t,'mastery')
  near(t.dps().skillTotal,base*1.375)
  assert.equal(t.bonuses().flat.器用,undefined)
  assert.equal(t.bonuses().percent.器用,20)
  t.setCritSpeed(0)
  near(t.dps().skillTotal,base)
  t.undo()
  assert.equal(t.critSpeed,3000)
  t.setSkillStealth('flash',true)
  t.setSkillStealth('shadow',true)
  const saved = JSON.parse(JSON.stringify(t.snapshot()))
  const copy = new SkillTree(assassin)
  assert(copy.apply(saved))
  assert.deepEqual(copy.snapshot(),saved)
  near(copy.dps().skillTotal,(base+(260/15+180/25)*1.05)*1.375)
  for (const invalid of [-1,0.1,NaN,Infinity,'1000']) assert(!copy.setCritSpeed(invalid))
  assert.equal(copy.critSpeed,3000)
  assert(copy.apply({levels:{}}))
  assert.equal(copy.critSpeed,0)
  assert.deepEqual(copy.stealthSkills,[])
  assert(!new SkillTree(require('../jobs/monk.js')).setCritSpeed(3000))
})

test('未解放の隠密指定はプレビューだけに反映。解放後も同じ条件を使い、解除・取り消しで復元する', () => {
  const t = new SkillTree(assassin)
  const flash = node('flash')
  assert(t.setSkillStealth('flash',true))
  assert.equal(t.details(flash,1).power,660)
  assert.equal(t.dps().skillTotal,0)
  assert.equal(t.spent,0)
  assert.equal(t.dpsForBuild(t.raisePlan(flash)).skillTotal,44)
  up(t,'flash')
  assert.equal(t.dps().skillTotal,44)
  assert.equal(t.spent,2)
  assert(!t.setSkillStealth('flash',true))
  assert(!t.setSkillStealth('focus',true))
  assert(!t.setSkillStealth('wave','on'))
  for (const ids of ['flash',['focus'],['flash','flash'],['assassin:wave']]) {
    assert(!t.apply({...t.snapshot(),stealthSkills:ids}))
  }
  const saved = t.snapshot()
  assert(t.setSkillStealth('flash',false))
  near(t.dps().skillTotal,400/15)
  t.undo()
  assert.deepEqual(t.snapshot(),saved)
  t.reset()
  assert.equal(t.hasBuild,false)
  t.undo()
  assert.deepEqual(t.snapshot(),saved)
})

test('隠密3種の全8通りと旧版の保存データを、現在の編成と独立して再計算できる', () => {
  const t = new SkillTree(assassin)
  up(t,'flash')
  up(t,'wave')
  up(t,'shadow',5)
  t.setSpeeds(100,108)
  const base = t.snapshot()
  const ids = ['flash','wave','shadow']
  for (let mask = 0; mask < 8; mask++) {
    const enabled = ids.filter((id,i) => mask & (1 << i))
    const saved = {...base,stealthSkills:enabled}
    const expected = ((mask & 1 ? 660 : 400)/15 + (mask & 2 ? 1010 : 750)/20 + (mask & 4 ? 552 : 240)/20)*1.08
    near(t.dpsForBuild(saved,true).skillTotal,expected)
    assert(t.apply(saved))
    near(t.dps().skillTotal,expected)
    assert.deepEqual(t.dps().skills.filter(r=>r.followUp.active).map(r=>r.node.id),enabled)
  }
  for (const stealth of [false,true]) {
    const legacy = {...base,stealth}
    const expected = t.dpsForBuild({...base,stealthSkills:stealth ? ids : []}).skillTotal
    near(t.dpsForBuild(legacy,true).skillTotal,expected)
    assert(t.apply(legacy))
    near(t.dps().skillTotal,expected)
    assert.equal(t.snapshot().stealth,undefined)
    assert.deepEqual(t.stealthSkills,stealth ? ids : [])
    assert.equal(legacy.stealthSkills,undefined)
  }
})

test('全20マス最大で64 SP。隠密追撃を加算し、毒・割合・耐性変化はDPSに加算しない', () => {
  const t = new SkillTree(assassin)
  for (const n of t.nodes) up(t,n.id,n.max)
  assert.equal(t.spent,64)
  assert.deepEqual(t.bonuses(),{
    flat:{攻撃力:120,知力:80,器用:230,速さ:40},
    percent:{魔法威力:15,器用:20,物理クリ値:300,魔法クリ値:300,クリ倍率:50}
  })
  assert.deepEqual(t.dps().skills.map(r=>r.name),['黒龍牙撃','黒龍影伏波','大影切断','猛毒の吹き矢'])
  assert.equal(t.dps().skillTotal.toFixed(1),'154.5')
  t.setCritSpeed(3000)
  assert.equal(t.dps().skillTotal.toFixed(1),'206.1')
  t.setCritSpeed(0)
  for (const id of ['flash','wave','shadow']) t.setSkillStealth(id,true)
  const hidden = 668/9 + (960*1.15+234)/16 + 552/20 + 240*1.15/25
  near(t.dps().skillTotal,hidden*1.125)
  t.setCritSpeed(3000)
  near(t.dps().skillTotal,hidden*1.5)
  t.reset()
  assert.equal(t.spent,0)
  t.undo()
  assert.equal(t.spent,64)
})
