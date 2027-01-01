const { test } = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree')
const Inheritance = require('../inheritance')
const jobs = ['thief','fighter','wizard','cleric','monk','assassin','bishop','magicKnight','guardian','warlock',
  'dragLancer','dragSaber','dragBuster'].map(id => require('../jobs/' + id))

function roster() {
  const net = new Inheritance(jobs)
  for (const job of jobs) new SkillTree(job, net)
  return { net, ...Object.fromEntries(net.trees) }
}
function learn(t, id, lv = 1) {
  const target = t.byId.get(id)
  for (const n of t.path(target)) {
    while (t.level(n) < (n === target ? lv : 1)) assert(t.change(n,1), t.job.id + ' ' + n.id)
  }
}
function near(actual, expected) { assert(Math.abs(actual - expected) < 1e-8, actual + ' ≠ ' + expected) }

test('4系統で基本職・上級職2つ・竜職3つの間を相互に継承できる', () => {
  const { net } = roster()
  const paths = { thief:['monk','assassin'], cleric:['monk','bishop'],
    fighter:['magicKnight','guardian'], wizard:['magicKnight','warlock'] }
  for (const [base, pair] of Object.entries(paths)) {
    const group = [base,...pair,'dragLancer','dragSaber','dragBuster']
    for (const [id,t] of net.trees) {
      assert.equal(net.paths(id).includes(base),group.includes(id))
      assert.deepEqual(net.sources(t,base),group.includes(id) ? group.filter(src => src !== id) : [])
    }
  }
})

test('カウンターアタック、筋骨隆々、キュアサイレンスは継承先でLv.1の効果を使う', () => {
  const {fighter,guardian,bishop,cleric} = roster()
  learn(fighter,'counter',4)
  learn(fighter,'physique',5)
  assert(guardian.toggleLink('fighter:counter'))
  assert(guardian.toggleLink('fighter:physique'))
  const stats = guardian.bonuses()
  assert.equal(stats.flat.腕力,200)
  assert.equal(stats.flat.体力,200)
  assert.equal(stats.percent.攻撃力,undefined)
  learn(bishop,'cureSilence',5)
  assert(cleric.toggleLink('bishop:cureSilence'))
  assert.equal(SkillTree.details(cleric.equipped[0],1).type,'沈黙治癒')
})

test('選択継承69種を各対応職でLv.1として参照し、元職Lv.5の派生効果・名称を使わない', () => {
  const { net } = roster()
  assert.equal(net.skills.size,69)
  for (const src of net.trees.values()) {
    for (const n of src.nodes) learn(src,n.id,n.max)
  }
  for (const n of net.skills.values()) {
    const src = net.trees.get(n.source)
    assert(src.shareable(src.byId.get(n.localId)))
    assert(!n.inherited && n.max === 5)
    const d = SkillTree.details(src.byId.get(n.localId),1)
    assert.equal(n.name,d.name)
    let uses = 0
    for (const t of net.trees.values()) {
      for (const base of net.paths(t.job.id)) {
        const build = {levels:{},base,links:[n.id]}
        const valid = net.sources(t,base).includes(src.job.id)
        assert.equal(t.valid(build),valid)
        if (!valid) continue
        uses++
        const report = t.dpsForBuild(build)
        assert.deepEqual(report.equipped,[n])
        if (d.power) {
          assert.equal(report.skills.length,1)
          const [row] = report.skills
          assert.equal(row.name,n.name)
          assert.equal(row.level,1)
          assert.equal(row.interval,d.interval)
          near(report.skillTotal,d.power/d.interval)
        } else assert.equal(report.skillTotal,0)
      }
    }
    assert(uses >= 5)
  }
})

test('未解放・対象外・同職・他系統・重複・4枠目を拒否し、セットはSPを使わず取り消せる', () => {
  const {thief,monk,cleric,assassin,dragSaber} = roster()
  assert.equal(thief.toggleLink('monk:fist'),false)
  learn(thief,'shadow')
  learn(monk,'fist',5)
  learn(monk,'tiger')
  learn(assassin,'flash')
  learn(cleric,'angel')
  learn(dragSaber,'dance')
  for (const key of ['thief:shadow','cleric:angel','monk:wolf','monk:inheritMp','none','monk:root']) {
    assert.equal(thief.toggleLink(key),false)
  }
  assert(!thief.valid({levels:{},links:['monk:fist','monk:fist']}))
  const before = thief.dps().skillTotal
  for (const id of ['monk:fist','assassin:flash','dragSaber:dance']) assert(thief.toggleLink(id))
  assert(!thief.toggleLink('monk:tiger'))
  assert.equal(thief.spent,2)
  near(thief.dps().skillTotal,before+19+400/15+200/18)
  assert.equal(thief.equipped.length,3)
  thief.undo()
  near(thief.dps().skillTotal,before+19+400/15)
  assert(thief.setSkillStealth('assassin:flash',true))
  near(thief.dps().skillTotal,before+19+660/15)
  assert(thief.toggleLink('assassin:flash'))
  assert.deepEqual(thief.stealthSkills,[])
  near(thief.dps().skillTotal,before+19)
  assert(!monk.toggleLink('thief:fist'))
})

test('継承した黒龍2種はLv.1の本体にそれぞれ物理260を追撃。継承先の隠密と再使用速度を使う', () => {
  const {thief,assassin} = roster()
  learn(assassin,'flash',5)
  learn(assassin,'wave',5)
  assert(thief.toggleLink('assassin:flash'))
  assert(thief.toggleLink('assassin:wave'))
  thief.setSpeeds(100,108)
  near(thief.dps().skillTotal,(400/15+750/20)*1.08)
  assert(thief.setSkillStealth('assassin:flash',true))
  near(thief.dps().skillTotal,(660/15+750/20)*1.08)
  assert(thief.setSkillStealth('assassin:wave',true))
  near(thief.dps().skillTotal,(660/15+1010/20)*1.08)
  assert.deepEqual(thief.dps().skills.map(r=>[r.level,r.power,r.magicPower,r.hits]),[[1,660,400,3],[1,1010,750,4]])
  assert.deepEqual(assassin.stealthSkills,[])
})

test('継承した隠密の保存・読込は継承元に影響せず、基本職の変更で対象外になった技の指定を解除する', () => {
  const {net,monk,assassin} = roster()
  const legacy = {base:'thief',levels:{},links:['assassin:flash','assassin:wave'],stealth:true}
  near(monk.dpsForBuild(legacy,true).skillTotal,660/15+1010/20)
  assert(net.load(monk,legacy))
  near(monk.dps().skillTotal,660/15+1010/20)
  assert(monk.setSkillStealth('assassin:wave',false))
  const saved = monk.snapshot()
  assert(monk.switchBase('cleric'))
  assert(!monk.stealthSkills.includes('assassin:flash'))
  assert(!monk.setSkillStealth('assassin:flash',true))
  monk.undo()
  assert.deepEqual(monk.snapshot(),saved)
  assassin.reset()
  assert.equal(monk.dps().skillTotal,0)
  assert(!monk.snapshot().stealthSkills.includes('assassin:flash'))
  assert(net.load(monk,saved))
  near(monk.dps().skillTotal,660/15+750/20)
  near(assassin.dps().skillTotal,400/15+750/20)
})

test('基本職の切替は共通の竜職を残し、他系統の技だけを外す', () => {
  const { thief,monk,cleric,dragSaber } = roster()
  learn(thief,'vital',5)
  learn(cleric,'angel')
  learn(dragSaber,'flameCut')
  assert(monk.toggleLink('thief:vital'))
  assert(monk.toggleLink('dragSaber:flameCut'))
  assert(!monk.switchBase('wizard'))
  assert(monk.switchBase('cleric'))
  assert.deepEqual(monk.links,['dragSaber:flameCut'])
  assert(monk.toggleLink('cleric:angel'))
  assert(!monk.toggleLink('thief:vital'))
  monk.undo()
  monk.undo()
  assert.equal(monk.base,'thief')
  near(monk.dps().skillTotal,30+602/23)
})

test('元職の枝解除・リセットに追従。元に戻したときも二重に数えない', () => {
  const {thief,assassin} = roster()
  learn(thief,'vital')
  assert(assassin.toggleLink('thief:vital'))
  assert.equal(assassin.spent,0)
  assert(assassin.hasBuild)
  assert(thief.removeBranch(thief.byId.get('shadow')))
  assert.equal(assassin.dps().skillTotal,0)
  assert.equal(assassin.equipped.length,0)
  thief.undo()
  assert.equal(assassin.dps().skillTotal,30)
  assassin.reset()
  assert.equal(assassin.dps().skillTotal,0)
  assassin.undo()
  assert.equal(assassin.dps().skillTotal,30)
  thief.reset()
  assert.equal(assassin.dps().skillTotal,0)
})

test('連発は1つ、詠唱なしは合間に発動。ウィザードとウォーロックの同じIDも区別する', () => {
  const {wizard,warlock,dragLancer} = roster()
  learn(wizard,'thunder')
  learn(warlock,'thunder')
  learn(dragLancer,'groundCharge')
  assert(wizard.toggleLink('warlock:thunder'))
  assert(wizard.toggleLink('dragLancer:groundCharge'))
  assert.equal(wizard.dps().bestCast.name,'サンダー')
  near(wizard.dps().skillTotal,208/2+340/40)
  assert(warlock.toggleLink('wizard:fire'))
  assert(warlock.toggleLink('wizard:thunder'))
  near(warlock.dps().skillTotal,208/2+340/40)
  const {cleric,bishop} = roster()
  learn(cleric,'angel')
  learn(bishop,'divineArrow',5)
  assert(cleric.toggleLink('bishop:divineArrow'))
  near(cleric.dps().skillTotal,598/4+100/3)
  assert(cleric.setWaitForCast(true))
  near(cleric.dps().skillTotal,598/4+100/4)
})

test('魔導銃は最大の1種を採用。連発を使う場合は無詠唱だけを重ねる', () => {
  const { dragBuster,dragLancer,monk } = roster()
  learn(dragBuster,'magiBlaze')
  learn(dragLancer,'groundCharge')
  assert(monk.toggleLink('dragBuster:magiBreath'))
  assert(monk.toggleLink('dragBuster:magiBlaze'))
  near(monk.dps().skillTotal,768/8)
  assert(monk.toggleLink('dragLancer:groundCharge'))
  near(monk.dps().skillTotal,350/5)
  assert.equal(monk.dps().skills.filter(s => s.contribution).length,1)
})

test('継承した物理・魔法成分に転職先の適切な倍率を掛ける', () => {
  const {thief,dragSaber} = roster()
  learn(thief,'insight',5)
  learn(thief,'gale',5)
  learn(dragSaber,'thunderCut',5)
  assert(thief.toggleLink('dragSaber:thunderCut'))
  near(thief.dps().skillTotal,(160*1.08+524)*1.125/24)
  assert(dragSaber.toggleLink('thief:gale'))
  assert.equal(dragSaber.bonuses().flat.速さ,50)
  near(dragSaber.dps().magicFactor,1)
})

test('継承した防御のかまえは防御力参照攻撃を強化し、固定上昇値は能力だけに加算', () => {
  const { fighter,guardian } = roster()
  learn(guardian,'charge',5)
  learn(fighter,'stance',5)
  const before = guardian.dps().skills.find(r=>r.node.id==='charge').value
  const defense = guardian.bonuses().flat.防御力 || 0
  assert(guardian.toggleLink('fighter:stance'))
  near(guardian.dps().skills.find(r=>r.node.id==='charge').value,before*1.05)
  assert.equal(guardian.bonuses().flat.防御力,defense+400)
})

test('属性盾の効果は1つ。自動継承マスは枠を使わず、対象系統のみ能力に反映', () => {
  const { thief,assassin,bishop,dragBuster } = roster()
  learn(assassin,'inheritAttack')
  assert.equal(thief.bonuses().flat.攻撃力,40)
  assert.equal(bishop.bonuses().flat.攻撃力,undefined)
  assert.equal(thief.equipped.length,0)
  assert.equal(thief.dps().skillTotal,0)
  learn(dragBuster,'ground')
  learn(dragBuster,'wind')
  thief.toggleLink('dragBuster:ground')
  thief.toggleLink('dragBuster:wind')
  assert.equal(thief.bonuses().flat.風耐性,30)
  assert.equal(thief.bonuses().flat.土耐性,undefined)
  thief.toggleLink('dragBuster:wind')
  assert.equal(thief.bonuses().flat.土耐性,30)
})

test('保存スロットのプレビューではSPを振らない。読込時に不足マスだけを復元し、旧版の構成も読める', () => {
  const {net,thief,monk} = roster()
  learn(thief,'vital',5)
  learn(thief,'seal',5)
  assert(monk.toggleLink('thief:vital'))
  assert(monk.toggleLink('thief:seal'))
  const saved = JSON.parse(JSON.stringify(monk.snapshot()))
  monk.reset()
  thief.reset()
  learn(thief,'feint',4)
  const plans = net.missing(monk,saved)
  assert.equal(plans.get(thief).size,4)
  assert(!monk.apply(saved))
  near(monk.dpsForBuild(saved,true).skillTotal,36)
  assert.equal(thief.spent,4)
  assert(net.load(monk,saved))
  assert.equal(thief.levels.feint,4)
  assert.equal(thief.levels.vital,1)
  assert.equal(thief.spent,8)
  near(monk.dps().skillTotal,36)
  assert(net.load(monk,{ levels:{fist:2} }))
  assert.deepEqual(monk.equipped,[])
  assert.equal(monk.spent,2)
  assert(!net.load(monk,{levels:{},base:'wizard',links:['wizard:fire']}))
})

test('詠唱と再使用のある継承技が共有の魔導銃を上回る場合は、採用中の表示も切り替える', () => {
  const { dragBuster,dragLancer } = roster()
  learn(dragBuster,'magiBreath')
  learn(dragLancer,'overstrike')
  assert(dragBuster.dps().sharedGun)
  assert(dragBuster.toggleLink('dragLancer:overstrike'))
  const report = dragBuster.dps()
  assert.equal(report.sharedGun,null)
  assert.equal(report.fallback.name,'オーバーストライク')
  near(report.skillTotal,500/7)
})
