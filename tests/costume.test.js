const { test } = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree')
const Inheritance = require('../inheritance')
const RightHand = require('../costume')
const thief = require('../jobs/thief')
const wizard = require('../jobs/wizard')
const monk = require('../jobs/monk')

const ids = RightHand.skills.map(n => n.id)
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-8, a + ' ≠ ' + b)
const detail = (tree, id) => tree.details(RightHand.skills.find(n => n.id === id), 1)

test('右手SRの11装備は独立した技。多段、範囲、無詠唱は1体あたりの合計で比較する', () => {
  const tree = new SkillTree(thief)
  assert.equal(new Set(ids).size,11)
  assert.equal(new Set(RightHand.skills.map(n => n.item)).size,11)
  assert(tree.apply({levels:{},costumes:ids,costumeInterval:0}))
  const report = tree.dps()
  assert.equal(report.costume.rows.length,11)
  assert.equal(tree.spent,0)
  assert.equal(report.baseDps,0)
  near(report.combinedDps, (900+944+1050+1000)/61.8 + (944+990)/62 + 750/60 + 2800/63.5 + 2900/124.5)
  assert.deepEqual(ids.map(id => detail(tree,id).hits),[1,2,2,1,2,5,2,1,1,1,5])
  assert.equal(detail(tree,'shadowless').cast,0)
  assert.equal(detail(tree,'freeze').power,1400)
})

test('職業と継承の攻撃に時間を確保。通常攻撃は1回だけ加算し、装備の威力に物理補正を適用', () => {
  const net = new Inheritance([thief,monk])
  const t = new SkillTree(thief,net)
  const m = new SkillTree(monk,net)
  assert(m.apply({levels:{fist:1}}))
  assert(t.apply({levels:{feint:1,insight:5},links:['monk:fist'],costumes:['shining','cursed'],attackSpeed:100}))
  const report = t.dps()
  near(report.baseDps, (200/10+190/10+100/4)*1.08)
  near(report.costume.available, 1-1/10-1/10)
  near(report.costume.gain, (900*1.08 + 500*1.08 + 500)/61.8)
  near(report.combinedDps, report.baseDps+report.costume.gain)
  assert.deepEqual(t.snapshot().links,['monk:fist'])
  assert.equal(t.spent,6)
  assert(t.raisePlan(t.byId.get('feint')).costumes.includes('shining'))
  m.reset()
  near(t.dps().costume.available, 0.9)
})

test('詠唱・再使用を別々に短縮。持ち替え時間を含めても発動間隔と残り時間を超えない', () => {
  const t = new SkillTree(thief)
  const build = {levels:{feint:1},castSpeed:150,cooldownSpeed:200,swapTime:0.5,costumes:['shining']}
  const report = t.dpsForBuild(build)
  const r = report.costume.rows[0]
  near(r.interval,30.9)
  near(r.duration,1.5)
  near(r.rate,1/30.9)
  near(report.costume.available,0.8)
  near(report.costume.gain,900/30.9)
  near(report.costume.used,1.5/30.9)
})

test('残り時間を使い切ったら追加効果は頭打ち。選択順によらず効率の高い装備を優先する', () => {
  const t = new SkillTree(thief)
  const run = (costumes, cooldownSpeed = 490) => t.dpsForBuild({levels:{feint:1}, actionTime:2,cooldownSpeed,costumes})
  const limited = run(ids)
  near(limited.costume.used,0.02)
  near(limited.costume.gain,1050/(2+1)*0.02)
  near(limited.combinedDps,run(['rebellion']).combinedDps)
  near(limited.combinedDps,run([...ids].reverse()).combinedDps)
  near(run(ids,510).costume.gain,0)
  near(run(ids,510).combinedDps,run([],510).combinedDps)
  for (const r of limited.costume.rows) assert(r.rate <= 1/r.interval + 1e-10)
})

test('連発魔法を撃てなかった分だけ引き、再使用待ちには連発へ戻る。弱い装備は使わない', () => {
  const t = new SkillTree(wizard)
  const build = {levels:{fire:1},swapTime:0,costumes:['dark']}
  const report = t.dpsForBuild(build)
  near(report.baseDps,113/2)
  near(report.combinedDps,(1400+60*(113/2))/63.5)
  near(t.dpsForBuild({...build,swapTime:1}).costume.gain, (1400-4.5*113/2)/63.5)
  const fast = t.dpsForBuild({...build, castSpeed:500, swapTime:3})
  near(fast.costume.gain,0)
  near(fast.costume.used,0)
  near(fast.combinedDps,fast.bestCast.value)
})

test('与ダメージは全段と継続6回を含み、複合はそれぞれのクリ時期待倍率を使う', () => {
  const t = new SkillTree(thief)
  assert(t.importStats({attack:10000, magicAttack:26425,intellect:10225,physicalCrit:150, magicCrit:114}))
  const dmg = id => t.damage(detail(t,id))
  near(dmg('shining').normal,9000)
  near(dmg('shining').critical,17100)
  near(dmg('thrust').normal,9440)
  near(dmg('cursed').normal,5000+15500)
  near(dmg('cursed').critical,5000*1.9+15500*1.72)
  near(dmg('dark').normal,31*(1400+15*6))
  near(dmg('water').critical,31*(1400+15*6)*1.72)
})

test('オシャレ単独の保存、読込、解除、取り消し、職業別の独立と旧スロット互換', () => {
  const a = new SkillTree(thief)
  const b = new SkillTree(wizard)
  const old = a.snapshot()
  assert(a.apply({...old,costumes:ids,actionTime:0.5,swapTime:1.5}))
  const saved = JSON.parse(JSON.stringify(a.snapshot()))
  assert(a.hasBuild)
  assert.deepEqual(b.costumes,[])
  assert.equal(a.dpsForBuild(old,true).combinedDps,0)
  a.reset()
  assert(!a.hasBuild)
  a.undo()
  assert.deepEqual(a.snapshot(),saved)
  a.undo()
  assert.deepEqual(a.snapshot(),old)
  assert(a.apply(saved))
  assert.deepEqual(a.snapshot(),saved)
  assert(a.apply(old))
  assert.equal(a.actionTime,1)
  assert.equal(a.swapTime,1)
  assert.deepEqual(a.costumes,[])
  for (const costumes of [null,{},'dark',['dark','dark'],['unknown'],['thief:shadow']]) {
    assert(!a.apply({...old,costumes}))
  }
  assert(!a.apply({...old,actionTime:0}))
  assert(!a.apply({...old,swapTime:-1}))
  assert.deepEqual(a.snapshot(),old)
})

test('シーフ31 SPで5本が収まり、11本では使い切れない。持ち替えを短縮すると余裕が生まれる', () => {
  const t = new SkillTree(thief)
  const levels = {feint:5,shadow:1,seal:4,attackUpper:1,attackLeft:1,vital:4,sleep:4,snare:1,insight:5,gale:5}
  const five = ['shining','thrust','purge','cursed','rebellion']
  assert(t.apply({levels,attackSpeed:358,castSpeed:114,cooldownSpeed:108,costumes:five}))
  const r = t.dps()
  assert.equal(t.spent,31)
  assert.equal(r.baseDps.toFixed(1),'343.5')
  assert.equal(r.combinedDps.toFixed(1),'445.8')
  assert(r.costume.used < r.costume.available)
  const all = {...t.snapshot(),costumes:ids}
  const capped = t.dpsForBuild(all).costume
  near(capped.rate*60,6)
  assert(capped.used < capped.available)
  const busy = t.dpsForBuild({...all,costumeInterval:0}).costume
  near(busy.available,busy.used)
  assert(busy.rows.some(row => row.rate === 0))
  assert(t.apply({...all,swapTime:0,costumeInterval:0}))
  assert.equal(t.snapshot().swapTime,0)
  assert(t.dps().costume.gain > busy.gain)
})

test('使用間隔は全装備で共通。初期値は10秒で毎分6回、15秒なら4回、制限なしなら従来の値', () => {
  const t = new SkillTree(thief)
  const build = {levels:{},costumes:ids}
  assert(t.apply(build))
  assert.equal(t.costumeInterval,10)
  const initial = t.dps().costume
  near(initial.rate*60,6)
  near(initial.rows.reduce((sum,r) => sum + r.rate,0), initial.rate)
  near(initial.gain,initial.rows.reduce((sum,r) => sum + r.contribution,0))
  const limited = t.dpsForBuild({...build,costumeInterval:15}).costume
  near(limited.rate*60,4)
  assert(limited.gain < initial.gain)
  const unrestricted = t.dpsForBuild({...build,costumeInterval:0}).costume
  assert(unrestricted.gain > initial.gain)
  assert(unrestricted.rate > 6/60)
  for (const r of initial.rows) assert(r.rate >= 0 && r.rate <= 1/r.interval + 1e-10)
})

test('回数の上限では高威力の攻撃が優先。弱い技の追加や選択順でDPSは下がらない', () => {
  const t = new SkillTree(thief)
  const run = costumes => t.dpsForBuild({levels:{},costumes, cooldownSpeed:200, costumeInterval:60}).costume
  const main = run(['rebellion'])
  near(main.rate,1/60)
  near(main.gain,1050/60)
  near(run(['rebellion','shadowless']).gain,main.gain)
  near(run(['shadowless','rebellion']).gain,main.gain)
  const stronger = run(['rebellion','shadowless','dark'])
  near(stronger.gain,1400/60)
  assert(stronger.rows.find(r=>r.node.id === 'dark').rate > 0)
})

test('時間と回数が両方足りない場合は、詠唱の短い技と大技を組み合わせる', () => {
  // 毎秒0.1回、空きは毎秒0.3秒。短い技を0.06回、長い技を0.04回使うと両方を満たす。
  const rates = RightHand.allocate([
    {duration:2,net:750,interval:10}, {duration:4.5,net:1400,interval:10}
  ],0.3,0.1)
  near(rates[0],0.06)
  near(rates[1],0.04)
  near(rates[0]*2+rates[1]*4.5,0.3)
})

test('魔法連発中にも共通の使用間隔を適用し、消費した時間分の連発だけを差し引く', () => {
  const t = new SkillTree(wizard)
  const r = t.dpsForBuild({levels:{fire:1},costumes:['dark','water'],costumeInterval:60})
  near(r.costume.rate,1/60)
  near(r.combinedDps,113/2+(1400-4.5*113/2)/60)
  const fast = t.dpsForBuild({levels:{fire:1},costumes:ids,castSpeed:500,swapTime:3})
  near(fast.costume.rate,0)
})

test('保存構成ごとの間隔をプレビューと読込に使用し、未設定の旧データと取り消しにも対応', () => {
  const t = new SkillTree(thief)
  const old = {levels:{feint:1},costumes:ids}
  assert(t.apply({...old,costumeInterval:15}))
  const saved = JSON.parse(JSON.stringify(t.snapshot()))
  assert.equal(saved.costumeInterval,15)
  assert.equal(t.raisePlan(t.byId.get('feint')).costumeInterval,15)
  assert(t.apply({...old,costumeInterval:0}))
  assert.equal(t.snapshot().costumeInterval,0)
  near(t.dpsForBuild(saved,true).costume.rate*60,4)
  near(t.dpsForBuild(old,true).costume.rate*60,6)
  assert(t.dps().costume.rate > 6/60)
  t.undo()
  assert.deepEqual(t.snapshot(),saved)
  assert(t.apply(old))
  assert.equal(t.costumeInterval,10)
  assert(!Object.hasOwn(t.snapshot(),'costumeInterval'))
  assert(t.apply(saved))
  t.undo()
  assert.equal(t.costumeInterval,10)
  for (const costumeInterval of [null,'10',false,-1,1.5,61,NaN,Infinity]) {
    assert(!t.apply({...old,costumeInterval}))
  }
})
