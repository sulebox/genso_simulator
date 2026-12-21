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

test('13職すべてで速度100が従来どおり。各攻撃の詠唱・再使用を別々に補正する', () => {
  for (const job of jobs) {
    const tree = new SkillTree(job)
    assert.deepEqual([tree.castSpeed,tree.cooldownSpeed],[100,100])
    assert(tree.apply({levels:Object.fromEntries(job.nodes.map(n=>[n.id,n.max]))}))
    const before = tree.dps()
    const spent = tree.spent
    assert(tree.setSpeeds(114,108))
    assert.equal(tree.spent,spent)
    const after = tree.dps()
    assert.equal(before.skills.length,after.skills.length)
    for (const r of after.skills) {
      const d = SkillTree.details(r.node,r.level)
      near(r.cast,d.cast * 50 / 64)
      near(r.cooldown,d.cooldown / 1.08)
      near(r.interval,d.cast * 50 / 64 + d.cooldown / 1.08)
      near(r.base,d.power/d.interval)
      const old = before.skills.find(s=>s.node===r.node)
      near(r.value,old.value * d.interval / r.interval)
    }
    near(after.skillTotal,after.skills.reduce((sum,r)=>sum+(r.contribution||0),0))
    tree.undo()
    assert.equal(tree.dps().skillTotal,before.skillTotal)
  }
})

test('詠唱速度150で半分、200で3分の1。詠唱速度マスはステータス入力に重ねない', () => {
  const t = create('wizard')
  learn(t,'fire')
  learn(t,'inheritCast')
  assert.equal(t.bonuses().flat.詠唱速度,8)
  for (const [speed,time,dps] of [[100,2,56.5],[150,1,113],[200,2/3,169.5],[75,4,28.25]]) {
    t.setSpeeds(speed,108)
    const d = t.details(t.byId.get('fire'),1)
    assert.equal(d.baseCast,2)
    assert.equal(d.cast,time)
    assert.equal(d.cooldown,0)
    near(t.dps().skillTotal,dps)
    assert.equal(t.dps().bestCast.node.id,'fire')
  }
})

test('シーフの画像の114／108で、10秒のフェイントアタックはDPS 21.6。レベルアップ予測にも反映', () => {
  const t = create('thief')
  const n = t.byId.get('feint')
  assert(t.setSpeeds(114,108))
  assert.equal(t.spent,0)
  const plan = t.raisePlan(n)
  near(t.dpsForBuild(plan).skillTotal,21.6)
  assert(t.change(n,1))
  const d = t.details(n,1)
  near(d.cooldown,10/1.08)
  assert.equal(d.cast,0)
  assert.equal(d.baseCooldown,10)
  assert.equal(d.dps,'21.6')
  near(t.dps().skillTotal,21.6)
  near(t.dpsForBuild(t.raisePlan(n)).skillTotal,254*1.08/10)
  t.setSpeeds(200,108)
  near(t.dps().skillTotal,21.6)
})

test('詠唱の合間では丸め前の周期で待ち時間を判定。ちょうど7回で再使用可能なら8回目まで待たない', () => {
  const t = create('wizard')
  learn(t,'fire',5)
  learn(t,'thunder')
  t.setSpeeds(113,108)
  near(t.dps().skillTotal,208/(100/63)+258/(12/1.08))
  assert(t.setWaitForCast(true))
  const synced = t.dps()
  assert.equal(synced.instants[0].useInterval,synced.instants[0].interval)
  near(synced.instants[0].useInterval,7 * 100/63)
  t.setSpeeds(114,108)
  const delayed = t.dps()
  near(delayed.instants[0].useInterval,12.5)
  near(delayed.skillTotal,208/1.5625+258/12.5)
})

test('マジックナイトは詠唱と再使用を足した周期が設定に応じて変化する', () => {
  const t = create('magicKnight')
  learn(t,'wave')
  t.setSpeeds(150,120)
  const d = t.details(t.byId.get('wave'),1)
  assert.deepEqual([d.baseInterval,d.cast,d.cooldown,d.interval],[32,1,25,26])
  near(t.dps().skillTotal,350/10*1.2)
  assert(t.setIncludeCasts(true))
  near(t.dps().skillTotal,350/10*1.2+192/26)
})

test('魔導銃の共有枠は速度補正後のDPSで選び直す', () => {
  const t = create('dragBuster')
  learn(t,'frostBuster')
  learn(t,'magiBlaze')
  assert.equal(t.dps().sharedGun.node.id,'magiBlaze')
  t.setSpeeds(100,108)
  assert.equal(t.dps().sharedGun.node.id,'frostBuster')
  near(t.dps().skillTotal,520/(1+4.5/1.08))
  t.setSpeeds(150,108)
  assert.equal(t.dps().sharedGun.node.id,'magiBlaze')
  near(t.dps().skillTotal,768/(2+4/1.08))
})

test('選択継承は継承先の速度を使う。候補の予測・セット・保存プレビューも一致する', () => {
  const net = new Inheritance(jobs)
  for (const j of jobs) new SkillTree(j,net)
  const wiz = net.trees.get('wizard'), mk = net.trees.get('magicKnight'), wl = net.trees.get('warlock')
  learn(wiz,'fire',5)
  learn(mk,'fireArrow',5)
  wiz.setSpeeds(200,150)
  mk.setSpeeds(150,200)
  wl.setSpeeds(114,108)
  assert(wl.toggleLink('wizard:fire'))
  near(wl.dps().skillTotal,113/1.5625)
  const expected = 113/1.5625 + 350*1.08/10
  near(wl.dpsForBuild(wl.linkPlan('magicKnight:fireArrow')).skillTotal,expected)
  assert(wl.toggleLink('magicKnight:fireArrow'))
  near(wl.dps().skillTotal,expected)
  const snapshot = JSON.parse(JSON.stringify(wl.snapshot()))
  wiz.setSpeeds(175,100)
  near(wl.dps().skillTotal,expected)
  wl.setSpeeds(100,100)
  near(wl.dpsForBuild(snapshot,true).skillTotal,expected)
  assert(net.load(wl,snapshot))
  assert.equal(wl.spent,0)
  near(wl.dps().skillTotal,expected)
})

test('職業ごとに保存し、旧データは100で読む。アサシンの速さと2つの速度は独立', () => {
  const t = create('assassin')
  learn(t,'flash')
  t.setCritSpeed(3000)
  const old = t.snapshot()
  const base = t.dps().skillTotal
  t.setSpeeds(114,108)
  const saved = JSON.parse(JSON.stringify(t.snapshot()))
  assert.equal(t.critSpeed,3000)
  near(t.dps().skillTotal,base*1.08)
  near(t.dpsForBuild(old).skillTotal,base)
  assert(t.apply(old))
  assert.deepEqual([t.castSpeed,t.cooldownSpeed],[100,100])
  t.undo()
  assert.deepEqual(t.snapshot(),saved)
  const copy = create('assassin')
  assert(copy.apply(saved))
  assert.equal(copy.critSpeed,3000)
  copy.reset()
  assert.deepEqual([copy.castSpeed,copy.cooldownSpeed],[114,108])
})

test('無効な速度を拒否し、同じ欄の連続入力を一度で取り消せる', () => {
  const t = create('thief')
  for (const bad of [0,-1,NaN,Infinity,1.5,'100',null,undefined]) {
    assert(!t.setSpeeds(bad,100))
    assert(!t.setSpeeds(100,bad))
  }
  assert(!t.setSpeeds(50,100))
  assert(!t.apply({levels:{},castSpeed:50}))
  assert(!t.apply({levels:{},cooldownSpeed:0}))
  assert.equal(t.history.length,0)
  assert(t.setSpeeds(100,1))
  const previous = t.history.at(-1)
  assert(t.setSpeeds(100,10,previous))
  assert(t.setSpeeds(100,108,previous))
  assert.equal(t.history.length,1)
  t.undo()
  assert.equal(t.cooldownSpeed,100)
})
