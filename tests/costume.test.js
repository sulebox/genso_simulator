const { test } = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree')
const Inheritance = require('../inheritance')
const CostumeSkills = require('../costume')
const costumeMatcher = require('../costume-ui')
const thief = require('../jobs/thief')
const wizard = require('../jobs/wizard')
const monk = require('../jobs/monk')

const original = CostumeSkills.skills.filter(n => n.slot === '右手' && n.rarity === 'SR' && n.power)
const ids = original.map(n => n.id)
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-8, a + ' ≠ ' + b)
const detail = (tree, id) => tree.details(CostumeSkills.skills.find(n => n.id === id), 1)

test('右手SRの11装備は独立した技。多段、範囲、無詠唱は1体あたりの合計で比較する', () => {
  const tree = new SkillTree(thief)
  assert.equal(new Set(ids).size,11)
  assert.equal(new Set(original.map(n => n.item)).size,11)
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
  assert(t.apply({levels:{feint:1,insight:5},links:['monk:fist'],costumes:['shining','cursed'],attackSpeed:100,rightAttackSpeed:0}))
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
  near(limited.costume.gain,1050/(2+1)*0.02 + 750*4.9/60)
  near(limited.combinedDps,run(['rebellion','shadowless']).combinedDps)
  near(limited.combinedDps,run([...ids].reverse()).combinedDps)
  const full = run(ids,510)
  near(full.costume.available,0)
  near(full.costume.gain,750*5.1/60)
  near(full.combinedDps,run(['shadowless'],510).combinedDps)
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
  assert(t.apply({levels,attackSpeed:358,baseAttackSpeed:239,castSpeed:114,cooldownSpeed:108,costumes:five}))
  const r = t.dps()
  assert.equal(t.spent,31)
  assert.equal(r.baseDps.toFixed(1),'327.6')
  assert.equal(r.combinedDps.toFixed(1),'429.9')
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

test('詠唱ありの使用間隔は共通。初期値は10秒で毎分6回、15秒なら4回、制限なしなら従来の値', () => {
  const t = new SkillTree(thief)
  const build = {levels:{},costumes:ids}
  assert(t.apply(build))
  assert.equal(t.costumeInterval,10)
  const initial = t.dps().costume
  near(initial.rate*60,6)
  near(initial.rows.filter(r => !r.instant).reduce((sum,r) => sum + r.rate,0), initial.rate)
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
  near(run(['rebellion','shining']).gain,main.gain)
  near(run(['shining','rebellion']).gain,main.gain)
  const stronger = run(['rebellion','shining','dark'])
  near(stronger.gain,1400/60)
  assert(stronger.rows.find(r=>r.node.id === 'dark').rate > 0)
})

test('時間と回数が両方足りない場合は、詠唱の短い技と大技を組み合わせる', () => {
  // 毎秒0.1回、空きは毎秒0.3秒。短い技を0.06回、長い技を0.04回使うと両方を満たす。
  const rates = CostumeSkills.allocate([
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
  near(fast.combinedDps,fast.bestCast.value + 750/60)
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

test('無影剣は詠唱枠が満杯でも常に別枠。ほかの攻撃の発動頻度・純増を変えない', () => {
  const t = new SkillTree(thief)
  const casts = CostumeSkills.skills.filter(n => n.cast && n.power).map(n => n.id)
  for (const costumeInterval of [0,10,60]) {
    const build = {levels:{},costumeInterval,swapTime:3,actionTime:2,costumes:casts}
    const before = t.dpsForBuild(build).costume
    const after = t.dpsForBuild({...build,costumes:['shadowless',...casts]}).costume
    if (costumeInterval) near(before.rate*costumeInterval,1)
    near(after.instantGain,12.5)
    near(after.gain,before.gain+12.5)
    near(after.used,before.used)
    near(after.rate,before.rate)
    assert.deepEqual(after.rows.filter(r => !r.instant),before.rows)
    const row = after.rows.find(r => r.instant)
    near(row.rate,1/60)
    near(row.duration,0)
    near(row.contribution,12.5)
  }
})

test('無詠唱の補正は物理・魔法と再使用速度を反映し、複数でも一つずつ加算', () => {
  const t = new SkillTree(thief)
  const build = {levels:{feint:1,insight:5},castSpeed:114,cooldownSpeed:108,costumes:['shadowless']}
  const report = t.dpsForBuild(build)
  near(report.costume.instantGain,750*1.08*1.08/60)
  // 今後の無詠唱攻撃の追加も、技名や登録順に依存しない。
  class Sample extends CostumeSkills {
    static skills = [...super.skills,{id:'example',max:1,power:500,magical:true,cast:0,cooldown:30}]
  }
  const gear = Sample.rotation(SkillTree,{...report,magicFactor:1.2},{...build,costumes:['shadowless','example']})
  near(gear.gain,report.costume.instantGain+500*1.2*1.08/30)
  near(gear.used,0)
  near(gear.rate,0)
})

test('LR20種とSR30種。攻撃32種と補助18種の一括選択、保存と読込', () => {
  const all = CostumeSkills.skills
  const costumes = all.map(n => n.id)
  assert.equal(new Set(costumes).size,50)
  assert.equal(new Set(all.map(n => n.item)).size,50)
  assert.equal(all.filter(n => n.rarity === 'LR').length,20)
  assert.equal(all.filter(n => n.rarity === 'SR').length,30)
  assert.equal(all.filter(n => n.power).length,32)
  assert.equal(all.filter(n => n.slot === 'セット').length,10)
  const t = new SkillTree(thief)
  assert(t.apply({levels:{},costumes}))
  const restored = new SkillTree(thief)
  assert(restored.apply(JSON.parse(JSON.stringify(t.snapshot()))))
  assert.deepEqual(restored.costumes,costumes)
  const r = restored.dps().costume
  near(r.gain,r.rows.reduce((sum,n) => sum+n.contribution,0))
  for (const {node,rate,interval} of r.rows) {
    assert(node.name && node.item && node.mp > 0 && node.cooldown > 0 && node.cast >= 0)
    assert(rate >= 0 && rate <= 1/interval+1e-10)
    if (!node.power) assert(node.effect && rate === 0)
  }
})

test('補助技は無詠唱の魔力ブーストも含め、攻撃や時間配分に影響しない', () => {
  const t = new SkillTree(wizard)
  const support = CostumeSkills.skills.filter(n => !n.power).map(n => n.id)
  const build = {levels:{fire:1},costumes:['sun','blaze','shadowless']}
  const withSupport = t.dpsForBuild({...build,costumes:[...support,...build.costumes]})
  const plain = t.dpsForBuild(build)
  near(withSupport.combinedDps,plain.combinedDps)
  near(withSupport.costume.used,plain.costume.used)
  near(withSupport.costume.rate,plain.costume.rate)
  near(withSupport.costume.instantGain,plain.costume.instantGain)
  assert.equal(t.damage(detail(t,'boost')),null)
  near(t.dpsForBuild({...build,costumes:support}).costume.gain,0)
})

test('LR・セット装備の多段、範囲と継続魔法を区別。終末の炎は物理2撃＋魔法12回', () => {
  const t = new SkillTree(thief)
  assert(t.importStats({attack:10000,magicAttack:26425,intellect:10225,physicalCrit:150,magicCrit:114}))
  const dmg = id => t.damage(detail(t,id))
  near(dmg('gungnir').normal,10*500*3)
  near(dmg('flame').normal,10*750*2+31*150*12)
  near(dmg('flame').critical,10*750*2*1.9+31*150*12*1.72)
  near(dmg('horn').normal,31*(2075+80*12))
  near(dmg('blizzard').normal,10*315*3)
  near(dmg('nine').normal,31*666*3)
  near(dmg('iron').normal,10*198*5)
  const r = t.dpsForBuild({levels:{},costumes:['flame','horn','blaze','hammer']})
  near(r.costume.gain,1500/62+2075/125+1500/123.5+1200/103)
})

function matchingIds(filters, {selected = [], search, group} = {}) {
  const matches = costumeMatcher(new Set(filters), search, group)
  return CostumeSkills.skills.filter(n => matches(n, selected.includes(n.id))).map(n => n.id)
}

test('種類を複数選ぶといずれかに一致する技を表示し、複合攻撃も1件だけ表示する', () => {
  const attacks = matchingIds(['魔法','物理'])
  assert.equal(attacks.length,32)
  assert.equal(attacks.filter(id => id === 'cursed').length,1)
  assert(matchingIds(['物理']).includes('cursed'))
  assert(matchingIds(['魔法']).includes('cursed'))
  assert(!matchingIds(['補助']).includes('cursed'))
  assert.deepEqual(matchingIds(['物理','魔法','補助']),matchingIds([]))
})

test('SR・LRは同時選択でき、種類とは掛け合わせる', () => {
  assert.equal(matchingIds(['SR']).length,30)
  assert.equal(matchingIds(['LR']).length,20)
  assert.deepEqual(matchingIds(['SR','LR']),matchingIds([]))
  assert.equal(matchingIds(['物理','SR']).length,12)
  assert.equal(matchingIds(['LR','魔法']).length,8)
  assert.equal(matchingIds(['魔法','物理','SR']).length,17)
  assert.deepEqual(matchingIds(['LR','補助','SR']),matchingIds(['補助']))
})

test('選択中、装備区分、名前検索を併用しても装備の選択は変わらない', () => {
  const selected = ['shadowless','iron','gungnir','donpen']
  assert.deepEqual(matchingIds(['選択中','物理','LR'],{selected}),['gungnir'])
  assert.deepEqual(matchingIds(['選択中','物理','SR'],{selected,group:'セット'}),['iron'])
  assert.deepEqual(matchingIds(['選択中','SR'],{selected,group:'無詠唱',search:'無影'}),['shadowless'])
  assert.deepEqual(matchingIds(['選択中','補助'],{selected,group:'頭・肩',search:'ｍｅｔａ'}),['donpen'])
  assert.deepEqual(matchingIds(['選択中','魔法'],{selected}),[])
  assert.deepEqual(selected,['shadowless','iron','gungnir','donpen'])
})
