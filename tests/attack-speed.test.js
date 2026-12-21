const {test} = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree')
const Inheritance = require('../inheritance')
const jobs = ['thief','fighter','wizard','cleric','monk','assassin','bishop','magicKnight',
  'guardian','warlock','dragLancer','dragSaber','dragBuster'].map(id => require('../jobs/' + id))

function create(id) { return new SkillTree(jobs.find(j => j.id === id)) }
function learn(tree,id,lv = 1) {
  const node = tree.byId.get(id)
  for (const step of tree.path(node)) {
    while (tree.level(step) < (step === node ? lv : 1)) assert(tree.change(step,1))
  }
}
function near(actual,expected) { assert(Math.abs(actual-expected)<1e-9,actual+' ≠ '+expected) }

test('攻速0〜300の4点を再現し、間隔を補間する。300を超えても間隔は連続して短くなる', () => {
  const t = create('thief')
  for (const [speed,seconds] of [[0,5],[50,4.5],[100,4],[150,3.125],[200,2.25],[250,1.8],[300,1.35],[358,1.0309761172]]) {
    assert(t.setAttackSpeed(speed))
    const report = t.dps()
    near(report.attackInterval,seconds)
    near(report.normalDps,100/seconds)
    assert.equal(report.skillTotal,0)
    assert.equal(report.combinedDps,report.normalDps)
    assert.equal(t.spent,0)
  }
  for (let s=1; s<=600; s++) {
    const next = SkillTree.attackInterval(s)
    assert(next > 0 && next < SkillTree.attackInterval(s-1))
  }
  assert(SkillTree.attackInterval(301) > 1.34)
})

test('全13職で空欄はスキルDPSのみ。攻速を入れても各スキルの周期・採用・威力は同じ', () => {
  for (const job of jobs) {
    const t = new SkillTree(job)
    assert.equal(t.attackSpeed,null)
    assert(t.apply({levels:Object.fromEntries(job.nodes.map(n=>[n.id,n.max])),castSpeed:114,cooldownSpeed:108}))
    const base = t.dps()
    assert.equal(base.attackInterval,null)
    assert.equal(base.normalDps,0)
    assert.equal(base.combinedDps,base.skillTotal)
    const sp = t.spent
    assert(t.setAttackSpeed(300))
    const after = t.dps()
    assert.equal(t.spent,sp)
    assert.deepEqual(after.skills,base.skills)
    assert.equal(after.skillTotal,base.skillTotal)
    near(after.combinedDps,base.skillTotal+100*after.normalFactor/1.35)
    assert(t.setAttackSpeed(null))
    assert.deepEqual(t.dps(),base)
  }
})

test('シーフの通常攻撃は威力100に見切りと砂嵐を1回ずつ反映。解放予測も同じ', () => {
  const t = create('thief')
  t.setAttackSpeed(300)
  const feint = t.byId.get('feint')
  near(t.dpsForBuild(t.raisePlan(feint)).combinedDps,20 + 100/1.35)
  learn(t,'feint')
  learn(t,'insight',5)
  learn(t,'gale',4)
  near(t.dps().normalDps,80)
  const forecast = t.dpsForBuild(t.raisePlan(t.byId.get('gale')))
  near(forecast.normalDps,90)
  learn(t,'gale',5)
  near(t.dps().combinedDps,forecast.combinedDps)
  near(t.dps().skillTotal,20*1.08*1.125)
  t.setSpeeds(150,108)
  near(t.dps().normalDps,90)
  near(t.dps().combinedDps,90+21.6*1.08*1.125)
})

test('アサシンの速さと攻速は独立。魔法威力だけの強化は通常攻撃に掛からない', () => {
  const t = create('assassin')
  learn(t,'focus',4)
  learn(t,'mastery',5)
  t.setAttackSpeed(100)
  near(t.dps().normalDps,25*1.10)
  t.setCritSpeed(2000)
  near(t.dps().normalDps,25*1.10*1.25)
  learn(t,'focus',5)
  near(t.dps().normalDps,25*1.25)
  t.setAttackSpeed(200)
  assert.equal(t.critSpeed,2000)
  near(t.dps().normalDps,100*1.25/2.25)
})

test('狩猟の刻は通常攻撃に適用し、魔導銃の威力は変えない', () => {
  const t = create('dragBuster')
  learn(t,'frostBullet')
  t.setAttackSpeed(100)
  learn(t,'hunt',1)
  near(t.dps().normalDps,25*1.10)
  learn(t,'hunt',5)
  near(t.dps().normalDps,25*1.15)
  near(t.dps().skillTotal,137/4)
})

test('継承技に使う速度は継承先のもの。通常攻撃を足すのは詠唱中も1回だけ', () => {
  const net = new Inheritance(jobs)
  for (const j of jobs) new SkillTree(j,net)
  const wiz = net.trees.get('wizard'), wl = net.trees.get('warlock'), mk = net.trees.get('magicKnight')
  learn(wiz,'fire',5)
  learn(mk,'fireArrow',5)
  wiz.setAttackSpeed(300)
  mk.setAttackSpeed(358)
  wl.setAttackSpeed(0)
  wl.setSpeeds(150,108)
  assert(wl.toggleLink('wizard:fire'))
  near(wl.dps().combinedDps,113+20)
  const plan = wl.linkPlan('magicKnight:fireArrow')
  near(wl.dpsForBuild(plan).combinedDps,113+350/10*1.08+20)
  assert(wl.toggleLink('magicKnight:fireArrow'))
  assert(wl.setWaitForCast(true))
  near(wl.dps().combinedDps,113+350/10+20)
  const saved = JSON.parse(JSON.stringify(wl.snapshot()))
  wl.setAttackSpeed(100)
  wiz.reset()
  near(wl.dpsForBuild(saved,true).combinedDps,113+350/10+20)
  assert(net.load(wl,saved))
  near(wl.dps().combinedDps,113+350/10+20)
  assert.equal(wiz.attackSpeed,300)
  assert.equal(wl.spent,0)
})

test('攻速の0・未入力を保存時も区別し、旧データは通常攻撃なしに戻す', () => {
  const t = create('thief')
  const old = t.snapshot()
  assert(!('attackSpeed' in old))
  t.setAttackSpeed(0)
  const saved = JSON.parse(JSON.stringify(t.snapshot()))
  assert.equal(saved.attackSpeed,0)
  near(t.dpsForBuild(old,true).combinedDps,0)
  assert(t.apply(old))
  assert.equal(t.attackSpeed,null)
  t.undo()
  assert.deepEqual(t.snapshot(),saved)
  const copy = create('thief')
  assert(copy.apply(saved))
  near(copy.dps().combinedDps,20)
  learn(copy,'feint')
  copy.reset()
  assert.equal(copy.attackSpeed,0)
  assert(copy.setAttackSpeed(null))
  assert.deepEqual(copy.snapshot(),old)
  assert.equal(copy.dps().combinedDps,0)
})

test('負数や小数は計算せず、攻速の連続入力はまとめて取り消せる', () => {
  const t = create('wizard')
  for (const bad of [-1, NaN, Infinity, 200.5, '100', 2**53, true]) {
    assert(!t.setAttackSpeed(bad))
    assert(!t.apply({levels:{},attackSpeed:bad}))
    assert.throws(()=>SkillTree.attackInterval(bad),RangeError)
  }
  assert.equal(t.history.length,0)
  assert(t.setAttackSpeed(3))
  const previous = t.history.at(-1)
  assert(t.setAttackSpeed(35,previous))
  assert(t.setAttackSpeed(358,previous))
  assert.equal(t.history.length,1)
  t.undo()
  assert.equal(t.attackSpeed,null)
  t.setAttackSpeed(100)
  t.setAttackSpeed(null,t.history.at(-1))
  assert.equal(t.history.length,0)
})
