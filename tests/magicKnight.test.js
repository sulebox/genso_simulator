const { test } = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree.js')
const magicKnight = require('../jobs/magicKnight.js')
const node = id => magicKnight.nodes.find(n => n.id === id)
const detail = (id, lv) => SkillTree.details(node(id), lv)
function up(t,id,count = 1) {
  for (let i = 0; i < count; i++) assert(t.change(node(id),1),id)
}

test('マジックナイトの4系統、レベル制13種と能力9マス。詳細を見ても未取得のまま', () => {
  const t = new SkillTree(magicKnight)
  const paths = [
    ['fireArrow','fireWard','attack','intellect','wave','inheritHp'],
    ['mp','thunderArrow','windWard','surge','inheritMp','thrust'],
    ['buckler','defense','inheritDefense','consume','earthWard'],
    ['hp','vision','frostArrow','waterWard','intellectRight']
  ]
  assert.equal(t.nodes.length,22)
  assert.equal(t.nodes.filter(n => n.stat).length,9)
  assert.equal(t.nodes.filter(n => n.inherited).length,3)
  for (const path of paths) assert.deepEqual(t.path(node(path.at(-1))).map(n => n.id),path)
  for (const n of t.nodes) {
    assert.equal(t.level(n),0)
    for (let lv = 1; lv <= n.max; lv++) {
      const d = detail(n.id,lv)
      assert.equal(d.name,lv === 5 ? n.finalName : n.name)
      assert(d.effect && d.type && !d.effect.includes('undefined'),n.id)
      if (!n.stat) assert(d.mp > 0 && d.cast >= 0 && d.cooldown > 0,n.id)
    }
  }
  assert.equal(t.spent,0)
  assert.equal(t.dps().skillTotal,0)
})

test('MP・HPを経由して自動解放。枝の解除と一括取り消し', () => {
  const t = new SkillTree(magicKnight)
  assert.equal(t.raisePlan(node('thrust')),null)
  assert.equal(t.raisePlan(node('thunderArrow')).cost,2)
  up(t,'thunderArrow')
  up(t,'vision')
  assert.equal(t.spent,4)
  assert.deepEqual(t.bonuses().flat,{最大MP:40,最大HP:40})
  up(t,'windWard')
  up(t,'surge')
  up(t,'thrust')
  assert.equal(t.spent,8)
  assert.equal(t.bonuses().flat.最大MP,80)
  assert(!t.change(node('mp'),-1))
  assert(t.removeBranch(node('mp')))
  assert.equal(t.spent,2)
  t.undo()
  assert.equal(t.spent,8)
  assert.equal(t.level(node('thrust')),1)
})

test('アロー3種は12月13日の物理・魔法威力とLv.5の各弱体効果を使用', () => {
  for (const [id,weakness,last] of [
    ['fireArrow','水耐性','物理耐性を50'],
    ['thunderArrow','火耐性','クリティカル耐性を30%'],
    ['frostArrow','風耐性','速さを30']
  ]) {
    for (let lv = 1; lv <= 5; lv++) {
      const d = detail(id,lv)
      assert.equal(d.magicPower,[250,316,344,429,494][lv-1])
      assert.equal(d.power - d.magicPower,[100,165,180,260,325][lv-1])
      assert.equal(d.interval,lv === 5 ? 12 : 10)
      assert(d.instant)
      const debuff = lv === 5 ? last : weakness + 'を' + [50,50,70,70][lv-1]
      assert(d.effect.includes([15,10,15,15,15][lv-1] + '秒間、敵の' + debuff))
    }
  }
})

test('マジックスラストのLv.5は魔属性の物理341×2。Lv.4からの低下も反映', () => {
  const t = new SkillTree(magicKnight)
  for (const id of ['thunderArrow','windWard','surge']) up(t,id)
  for (let lv = 1; lv <= 5; lv++) {
    const d = detail('thrust',lv)
    assert.equal(d.magicPower,[346,458,499,650,0][lv-1])
    assert.equal(d.power - d.magicPower,[220,286,312,390,682][lv-1])
    assert.equal(d.cooldown,[16,16,12,12,14][lv-1])
    up(t,'thrust')
    // 実装では物理・魔法を別々に割るので、合計を割る場合との丸め誤差を許容する。
    assert.ok(Math.abs(t.dps().skillTotal - (35 + d.power/d.cooldown)) < 1e-10, 'Lv.' + lv)
  }
  assert.equal(detail('thrust',5).type,'物理攻撃')
  assert.equal(detail('thrust',5).hits,2)
  assert(t.change(node('thrust'),-1))
  assert.equal(t.dps().skillTotal.toFixed(1),'121.7')
})

test('詠唱ありの2種は1撃の威力にヒット数を掛け、選択した場合だけ32秒周期で加算', () => {
  for (const [id,powers,hits] of [
    ['wave',[32,43,47,61,133],[6,6,8,8,4]],
    ['surge',[48,64,70,91,200],[7,7,9,9,5]]
  ]) {
    for (let i = 0; i < 5; i++) {
      const d = detail(id,i+1)
      assert.deepEqual([d.cast,d.cooldown,d.interval],[2,30,32])
      assert.equal(d.hits,hits[i])
      assert.equal(d.power,powers[i]*hits[i])
      assert.equal(d.magicPower,d.power)
    }
  }
  const t = new SkillTree(magicKnight)
  for (const id of ['fireArrow','fireWard','wave','thunderArrow','windWard','surge']) up(t,id)
  assert.equal(t.spent,9)
  assert.equal(t.dps().skillTotal,70)
  assert(t.setIncludeCasts(true))
  assert.equal(t.dps().skillTotal,70 + (32*6 + 48*7)/32)
  const next = t.raisePlan(node('wave'))
  assert.equal(t.dps(next.levels).skillTotal,70 + (43*6 + 48*7)/32)
  assert.equal(t.level(node('wave')),1)
  t.undo()
  assert.equal(t.dps().skillTotal,70)
})

test('属性の守りの能力値と耐性、加護への変化、マジカルガーダーのガード効果', () => {
  const t = new SkillTree(magicKnight)
  for (const id of ['fireArrow','thunderArrow','buckler','consume','vision','frostArrow']) up(t,id)
  for (const id of ['fireWard','windWard','waterWard','earthWard','buckler']) up(t,id,4 - t.level(node(id)))
  assert.deepEqual(t.bonuses().flat,{
    最大HP:40,最大MP:40,知力:100,速さ:100,精神:80,体力:80,ガード値:25,防御力:400,
    火耐性:80,風耐性:80,水耐性:80,土耐性:80,沈黙耐性:50
  })
  for (const id of ['fireWard','windWard','waterWard','earthWard']) {
    up(t,id)
    const effect = t.statEffects().find(r => r.node.id === id)
    assert.equal(effect.duration,'30秒')
    assert.match(effect.note,/ほぼ防ぎます/)
    assert.match(effect.note,/MPが30/)
  }
  up(t,'buckler')
  assert.deepEqual(t.bonuses().flat,{
    最大HP:40,最大MP:40,知力:250,速さ:250,精神:250,体力:250,ガード値:20,ガード効果:15,防御力:960,沈黙耐性:70
  })
})

test('マジックナイト全74 SP。詠唱設定も含めて保存した構成と現在の試算を区別する', () => {
  const t = new SkillTree(magicKnight)
  for (const n of t.nodes) up(t,n.id,n.max)
  assert.equal(t.spent,74)
  assert.equal(t.bonuses().flat.最大HP,340)
  assert.equal(t.bonuses().flat.知力,330)
  assert.equal(t.dps().skills.length,6)
  assert.equal(t.dps().skillTotal.toFixed(1),'253.5')
  const original = t.snapshot()
  assert(t.setIncludeCasts(true))
  assert.equal(t.dpsForBuild(original).skillTotal.toFixed(1),'253.5')
  assert.equal(t.dps().skillTotal.toFixed(1),'301.3')
  const saved = JSON.parse(JSON.stringify(t.snapshot()))
  assert(!t.valid({...saved,includeCasts:1}))
  t.reset()
  assert(t.apply(saved))
  assert(t.includeCasts)
  assert.equal(t.spent,74)
  assert.equal(t.dps().skillTotal.toFixed(1),'301.3')
  assert(!new SkillTree(require('../jobs/wizard.js')).setIncludeCasts(true))
})
