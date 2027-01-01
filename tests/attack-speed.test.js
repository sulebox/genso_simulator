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

test('基礎と右手から攻撃間隔を計算し、表示の丸め前の秒数でDPSを求める', () => {
  const t = create('thief')
  for (const [base,right,seconds] of [[0,0,5],[100,0,4],[0,100,2.5],[204,9,2.96/1.09],
    [239,119,2.61/2.19],[239,219,2.61/3.19],[239,300,2.61/4],[499,0,.01]]) {
    assert(t.apply({levels:{},baseAttackSpeed:base,rightAttackSpeed:right}))
    const report = t.dps()
    assert.equal(report.attackSpeeds.attackSpeed,base+right)
    near(report.attackInterval,seconds)
    near(report.normalDps,100/seconds)
    assert.equal(report.skillTotal,0)
    assert.equal(report.combinedDps,report.normalDps)
    assert.equal(t.spent,0)
  }
})

test('合計・基礎・右手のどの組み合わせでも同じ結果。保存するのは入力した2項目のみ', () => {
  const t = create('thief')
  const speeds = {attackSpeed:358,baseAttackSpeed:239,rightAttackSpeed:119}
  for (const key of Object.keys(speeds)) {
    const build = {levels:{}, ...speeds}
    delete build[key]
    assert(t.apply(build))
    assert.deepEqual(t.snapshot(),build)
    assert.deepEqual(t.dps().attackSpeeds,speeds)
    near(t.dps().normalDps,100*2.19/2.61)
    assert(t.clearAttackSpeeds())
    assert.equal(t.dps().attackInterval,null)
    near(t.dpsForBuild(build,true).normalDps,100*2.19/2.61)
    t.undo()
    assert.deepEqual(t.snapshot(),build)
  }
})

test('旧保存の合計を残し、内訳が決まるまで通常攻撃は除外。自動計算の欄からも更新できる', () => {
  const t = create('thief')
  const old = {levels:{feint:1},attackSpeed:358}
  assert(t.apply(old))
  assert.deepEqual(t.snapshot(),old)
  assert.equal(t.dps().attackInterval,null)
  near(t.dps().combinedDps,20)
  assert(t.setAttackSpeed(239,null,'baseAttackSpeed'))
  assert.equal(t.dps().attackSpeeds.rightAttackSpeed,119)
  assert(t.setAttackSpeed(219,null,'rightAttackSpeed'))
  assert.equal(t.dps().attackSpeeds.attackSpeed,458)
  near(t.dps().combinedDps,20+100*3.19/2.61)
  assert(t.setAttackSpeed(358))
  assert.equal(t.dps().attackSpeeds.rightAttackSpeed,119)
  assert(t.setAttackSpeed(null))
  assert.equal(t.dps().normalDps,0)
  assert.equal(t.baseAttackSpeed,239)
  assert(t.clearAttackSpeeds())
  assert(t.setAttackSpeed(119,null,'rightAttackSpeed'))
  assert.equal(t.dps().attackInterval,null)
  assert(t.setAttackSpeed(358))
  assert.equal(t.dps().attackSpeeds.baseAttackSpeed,239)
  assert(t.setAttackSpeed(240,null,'baseAttackSpeed'))
  assert.equal(t.dps().attackSpeeds.rightAttackSpeed,118)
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
    assert(t.setAttackSpeed(358))
    assert(t.setAttackSpeed(239,null,'baseAttackSpeed'))
    const after = t.dps()
    assert.equal(t.spent,sp)
    assert.deepEqual(after.skills,base.skills)
    assert.equal(after.skillTotal,base.skillTotal)
    near(after.combinedDps,base.skillTotal+100*after.normalFactor*2.19/2.61)
    assert(t.clearAttackSpeeds())
    assert.deepEqual(t.dps(),base)
  }
})

test('シーフの通常攻撃は威力100に見切りと砂嵐を1回ずつ反映。解放予測も同じ', () => {
  const t = create('thief')
  t.setAttackSpeed(358)
  t.setAttackSpeed(239,null,'baseAttackSpeed')
  const normal = 100*2.19/2.61
  const feint = t.byId.get('feint')
  near(t.dpsForBuild(t.raisePlan(feint)).combinedDps,20 + normal)
  learn(t,'feint')
  learn(t,'insight',5)
  learn(t,'gale',4)
  near(t.dps().normalDps,normal*1.08)
  const forecast = t.dpsForBuild(t.raisePlan(t.byId.get('gale')))
  near(forecast.normalDps,normal*1.08*1.125)
  learn(t,'gale',5)
  near(t.dps().combinedDps,forecast.combinedDps)
  near(t.dps().skillTotal,20*1.08*1.125)
  t.setSpeeds(150,108)
  near(t.dps().normalDps,normal*1.08*1.125)
  near(t.dps().combinedDps,(normal+21.6)*1.08*1.125)
})

test('アサシンの速さと攻速は独立。魔法威力だけの強化は通常攻撃に掛からない', () => {
  const t = create('assassin')
  learn(t,'focus',4)
  learn(t,'mastery',5)
  t.setAttackSpeed(100)
  t.setAttackSpeed(100,null,'baseAttackSpeed')
  near(t.dps().normalDps,25*1.13)
  t.setCritSpeed(2000)
  near(t.dps().normalDps,25*1.13*1.25)
  learn(t,'focus',5)
  near(t.dps().normalDps,25*1.25)
  t.setAttackSpeed(200)
  assert.equal(t.critSpeed,2000)
  near(t.dps().normalDps,100*1.25/2)
})

test('狩猟の刻は通常攻撃に適用し、魔導銃の威力は変えない', () => {
  const t = create('dragBuster')
  learn(t,'frostBullet')
  t.setAttackSpeed(100)
  t.setAttackSpeed(0,null,'rightAttackSpeed')
  for (let lv = 1; lv <= 5; lv++) {
    learn(t,'hunt',lv)
    const rate = [5,6,7,8,7][lv-1]
    const int = [200,210,230,260,250][lv-1]
    assert.equal(t.bonuses().percent.攻撃力,rate)
    assert.equal(t.bonuses().flat.知力,int)
    near(t.dps().normalDps,25*(1+rate/100))
    near(t.dps().skillTotal,137/6)
  }
})

test('継承技に使う速度は継承先のもの。通常攻撃を足すのは詠唱中も1回だけ', () => {
  const net = new Inheritance(jobs)
  for (const j of jobs) new SkillTree(j,net)
  const wiz = net.trees.get('wizard'), wl = net.trees.get('warlock'), mk = net.trees.get('magicKnight')
  learn(wiz,'fire',5)
  learn(mk,'fireArrow',5)
  wiz.setAttackSpeed(300)
  wiz.setAttackSpeed(200,null,'baseAttackSpeed')
  mk.setAttackSpeed(358)
  mk.setAttackSpeed(239,null,'baseAttackSpeed')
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
  assert.equal(wiz.baseAttackSpeed,200)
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

test('負数や小数、合計と矛盾する内訳、攻撃間隔が0以下になる基礎値は採用しない', () => {
  const t = create('wizard')
  for (const bad of [-1, NaN, Infinity, 200.5, '100', 2**53, true]) {
    for (const key of SkillTree.attackKeys) {
      assert(!t.setAttackSpeed(bad,null,key))
      assert(!t.apply({levels:{},[key]:bad}))
    }
    assert.throws(()=>SkillTree.attackInterval(bad,0),RangeError)
    assert.throws(()=>SkillTree.attackInterval(0,bad),RangeError)
  }
  for (const speeds of [{attackSpeed:238,baseAttackSpeed:239},{attackSpeed:100,rightAttackSpeed:101},
    {baseAttackSpeed:500},{attackSpeed:600,rightAttackSpeed:100},{baseAttackSpeed:1,rightAttackSpeed:Number.MAX_SAFE_INTEGER},
    {baseAttackSpeed:10,rightAttackSpeed:20,attackSpeed:40}]) {
    assert(!t.apply({levels:{},...speeds}))
  }
  assert.throws(()=>SkillTree.attackInterval(500,0),RangeError)
  assert.equal(t.history.length,0)
})

test('攻速の連続入力は欄ごとにまとめて取り消せる', () => {
  const t = create('wizard')
  assert(t.setAttackSpeed(3))
  const previous = t.history.at(-1)
  assert(t.setAttackSpeed(35,previous))
  assert(t.setAttackSpeed(358,previous))
  assert.equal(t.history.length,1)
  assert(t.setAttackSpeed(2,null,'baseAttackSpeed'))
  const second = t.history.at(-1)
  assert(t.setAttackSpeed(23,second,'baseAttackSpeed'))
  assert(t.setAttackSpeed(239,second,'baseAttackSpeed'))
  assert.equal(t.history.length,2)
  t.undo()
  assert.equal(t.attackSpeed,358)
  assert.equal(t.baseAttackSpeed,null)
  t.undo()
  assert.equal(t.attackSpeed,null)
  t.setAttackSpeed(100)
  t.setAttackSpeed(null,t.history.at(-1))
  assert.equal(t.history.length,0)
})
