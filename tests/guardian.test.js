const {test} = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree.js')
const guardian = require('../jobs/guardian.js')
const node = id => guardian.nodes.find(n => n.id === id)
const details = (id,lv) => SkillTree.details(node(id),lv)

function raise(t,id,count = 1) {
  for (let i = 0; i < count; i++) assert(t.change(node(id),1),id)
}
function build(...ids) {
  const t = new SkillTree(guardian)
  for (const id of ids) raise(t,id)
  return t
}
const lower = (t,id) => assert(t.change(node(id),-1),id)

test('ガーディアンの4方向、15スキルと能力・継承9マス。閲覧だけではSPを使わない', () => {
  const t = build()
  assert.equal(t.spent,0)
  assert.equal(t.dps().skillTotal,0)
  assert.equal(t.nodes.length,24)
  assert.equal(t.nodes.filter(n => n.max === 5).length,15)
  assert.equal(t.nodes.filter(n => n.inherited).length,3)
  assert.deepEqual(t.nodes.filter(n => n.parent === 'root').map(n => n.id),['hpTop','stance','charge','hpRight'])
  for (const path of [
    ['hpTop','roar','warCry','cover','rally'],
    ['hpTop','roar','counter','heavy'],
    ['stance','defense','wall','defenseUp','focus'],
    ['stance','defense','wall','defenseDown','fortress'],
    ['charge','needle','bunker','questHp'],
    ['charge','needle','bunker','thrust'],
    ['hpRight','unity','inheritHp','inheritDefense'],
    ['hpRight','unity','inheritHp','hpBottom']
  ]) assert.deepEqual(t.path(node(path.at(-1))).map(n => n.id),path)
  for (const n of t.nodes) {
    for (let lv = 1; lv <= n.max; lv++) {
      const d = details(n.id,lv)
      assert.equal(d.name,lv === 5 ? n.finalName : n.name)
      assert(d.effect && d.type && !d.effect.includes('undefined'),n.id)
      if (d.type !== 'パッシブ') assert(d.mp >= 0 && d.cast >= 0 && d.cooldown > 0,n.id)
    }
  }
  assert.equal(t.spent,0)
})

test('咆哮・一心盾への自動解放と、別々の継承HP。枝の解除をまとめて取り消せる', () => {
  const t = build()
  assert.equal(t.raisePlan(node('counter')),null)
  assert.equal(t.raisePlan(node('roar')).cost,2)
  assert.equal(t.raisePlan(node('unity')).cost,2)
  raise(t,'roar')
  assert.equal(t.bonuses().flat.最大HP,40)
  raise(t,'unity')
  assert.equal(t.bonuses().flat.最大HP,80)
  assert.equal(t.raisePlan(node('inheritDefense')).cost,2)
  raise(t,'inheritDefense')
  assert.equal(t.bonuses().flat.最大HP,120)
  for (const id of ['charge','needle','bunker','questHp']) raise(t,id)
  assert.equal(t.bonuses().flat.最大HP,420)
  assert.equal(t.spent,10)
  assert(!t.canLower(node('hpRight')))
  assert(t.removeBranch(node('hpRight')))
  assert.equal(t.bonuses().flat.最大HP,340)
  assert.equal(t.spent,6)
  t.undo()
  assert.equal(t.spent,10)
  assert.equal(t.bonuses().flat.最大HP,420)
})

test('威力修正表の4種を各レベルで確認。衝点突は麻痺判定だけが2回、弩級肉弾撃は挑発14', () => {
  for (const [id,powers,cooldowns] of [
    ['charge',[100,195,260,480,800],[6,6,5,5,6]],
    ['needle',[100,180,280,480,600],[5,5,5,5,20]],
    ['bunker',[150,300,400,750,750],[20,20,16,16,16]],
    ['thrust',[200,405,540,1020,2000],[30,30,24,24,18]]
  ]) {
    powers.forEach((power,i) => {
      const d = details(id,i+1)
      assert.equal(d.power,power)
      assert.equal(d.hits,1)
      assert.equal(d.interval,cooldowns[i])
      assert(d.instant)
      assert.equal(d.defenseBased,i === 4 && (id === 'charge' || id === 'thrust'))
    })
  }
  assert.equal(details('thrust',5).threat,14)
  assert.equal(details('thrust',4).threat,0)
  assert.equal(details('bunker',5).dps,'46.9')
  assert.equal(details('needle',4).dps,'96.0')
  assert.equal(details('needle',5).dps,'30.0')
  assert.equal(details('charge',5).mp,0)
})

test('防御力参照に変わる前後で、攻撃力と防御力の補正を分ける。先のレベルを試算しても現在値は維持', () => {
  const t = build('roar','warCry','cover','rally','stance')
  raise(t,'rally',4)
  raise(t,'charge',4)
  raise(t,'stance',3)
  assert.equal(t.dps().skillTotal.toFixed(1),'105.6')
  const plan = t.raisePlan(node('charge'))
  assert.equal(t.dps(plan.levels).skillTotal.toFixed(1),'173.3')
  assert.equal(t.level(node('charge')),4)
  raise(t,'charge')
  raise(t,'needle')
  const [charge,needle] = t.dps().skills
  assert.equal(charge.value.toFixed(1),'173.3')
  assert.equal(needle.value,22)
  raise(t,'stance')
  assert.equal(t.bonuses().flat.ガード効果,25)
  assert.equal(t.bonuses().percent.防御力,undefined)
  assert.equal(t.dps().skillTotal.toFixed(1),'155.3')
  lower(t,'rally')
  assert.equal(t.dps().skillTotal.toFixed(1),'153.3')
})

test('鋼の咆哮・不退転の護衛・真なる盾守への変化と取り消し', () => {
  const t = build('roar','warCry','cover','unity')
  for (const id of ['roar','cover','unity']) raise(t,id,3)
  assert.deepEqual(t.bonuses(), {
    flat:{最大HP:80,ガード値:20,ガード効果:5},
    percent:{防御力:5,ガード値:200,器用:-20}
  })
  assert.equal(details('roar',4).threat,114)
  for (const id of ['roar','cover','unity']) raise(t,id)
  assert.deepEqual(t.bonuses(),{flat:{最大HP:80,防御効率:15,ガード効果:10},percent:{ガード値:30}})
  assert.equal(details('roar',5).threat,123)
  assert.equal(details('cover',5).recovery,2)
  assert.equal(details('cover',5).cooldown,30)
  assert.equal(details('unity',5).type,'パッシブ')
  assert.equal(details('unity',5).cooldown,0)
  lower(t,'unity')
  assert.equal(t.bonuses().percent.器用,-20)
  t.undo()
  assert.equal(t.bonuses().percent.器用,undefined)
})

test('城壁の陣から気合防御と大城壁の陣を解放し、固定値・割合・耐性を別々に反映', () => {
  const t = build('stance','wall','focus','fortress')
  assert.equal(t.spent,7)
  for (const id of ['wall','focus','fortress']) raise(t,id,3)
  assert.deepEqual(t.bonuses(),{flat:{防御力:4040},percent:{防御力:45}})
  for (const id of ['wall','focus','fortress']) raise(t,id)
  assert.deepEqual(t.bonuses(),{flat:{防御力:3240,防御効率:25,物理耐性:20,クリ耐性:50},percent:{防御力:60}})
  assert.equal(t.statEffects().find(e=>e.node.id === 'fortress').duration,'15秒')
  assert.equal(t.dps().skillTotal,0)
})

test('反撃は追加威力の表示のみ。強化の再使用時間で割ってDPSにしない', () => {
  const t = build('roar','counter')
  raise(t,'counter',3)
  assert.equal(t.bonuses().flat.ガード値,15)
  assert.equal(t.bonuses().flat.ガード効果,5)
  assert.equal(t.bonuses().percent.防御力,3)
  for (const [i,power] of [250,265,280,300,250].entries()) {
    raise(t,'heavy')
    assert.equal(details('heavy',i+1).counterPower,power)
    assert.equal(details('heavy',i+1).dps,null)
    assert.equal(t.dps().skills.length,0)
    assert.equal(t.dps().skillTotal,0)
  }
  assert.equal(t.bonuses().flat.防御力,500)
  raise(t,'counter')
  assert.equal(t.bonuses().flat.ガード値,10)
  assert.equal(t.bonuses().percent.防御力,undefined)
})

test('ガーディアン84 SPの保存・初期化・読込。別の職業とは独立', () => {
  const t = build()
  for (const n of t.nodes) raise(t,n.id,n.max)
  assert.equal(t.spent,84)
  const saved = JSON.parse(JSON.stringify(t.snapshot()))
  t.reset()
  assert.equal(t.spent,0)
  assert.equal(t.dps().skillTotal,0)
  assert.equal(t.dpsForBuild(saved).skillTotal.toFixed(1),'451.2')
  assert(t.apply(saved))
  assert.equal(t.dps().skills.length,4)
  assert.equal(t.dps().skillTotal.toFixed(1),'451.2')
  assert.deepEqual(t.bonuses(),{
    flat:{最大HP:460,防御力:3820,防御効率:40,ガード効果:35,物理耐性:20,クリ耐性:50},
    percent:{攻撃力:10,魔法威力:10,ガード値:30,防御力:50}
  })
  assert(!new SkillTree(require('../jobs/magicKnight.js')).valid(saved))
})
