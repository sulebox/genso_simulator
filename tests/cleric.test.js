const { test } = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree.js')
const cleric = require('../jobs/cleric.js')
const node = id => cleric.nodes.find(n => n.id === id)
const detail = (id, level) => SkillTree.details(node(id), level)
const up = (tree, id, times = 1) => {
  for (let i = 0; i < times; i++) assert(tree.change(node(id), 1), id)
}

test('クレリックの起点3種と全24マス。未取得スキルの効果やLv.5を閲覧しても0 SP', () => {
  const t = new SkillTree(cleric)
  assert.deepEqual(t.nodes.filter(n => t.canRaise(n)).map(n => n.id), ['oath','selfHeal','angel'])
  assert.equal(t.nodes.filter(n => n.max === 5).length, 15)
  assert.equal(t.nodes.filter(n => n.stat).length, 9)
  assert.equal(t.nodes.filter(n => n.inherited).length, 3)
  for (const n of t.nodes) {
    for (let level = 1; level <= n.max; level++) {
      const d = SkillTree.details(n, level)
      assert(d.name && d.type && d.effect && !/undefined|NaN/.test(d.effect), n.id)
      if (level === 5) assert.notEqual(n.name,d.name)
      if (d.type !== 'パッシブ') assert([d.mp,d.cast,d.cooldown].every(Number.isFinite))
      assert(Number.isFinite(SkillTree.perSecond(d)))
    }
  }
  assert.deepEqual(t.snapshot(), {levels:{}})
  assert.equal(t.spent, 0)
  assert.equal(t.dps().skillTotal, 0)
})

test('セルフヒールからヒールへ精神を自動取得。解毒の先はMPと継承精神をまとめて解放できる', () => {
  const t = new SkillTree(cleric)
  up(t,'selfHeal')
  assert(!t.canRaise(node('cure')))
  up(t,'heal')
  assert.equal(t.spent, 3)
  assert.equal(t.bonuses().flat.精神,40)
  up(t,'cure')
  const plan = t.raisePlan(node('groupHeal'))
  assert.deepEqual(plan.via.map(n=>n.id),['mp','inheritSpirit'])
  assert.equal(plan.cost,3)
  up(t,'groupHeal')
  assert.equal(t.spent,7)
  assert.deepEqual(t.bonuses().flat,{精神:80,最大MP:40})
  assert.equal(t.raisePlan(node('liberty')).cost,1)
  t.undo()
  assert.equal(t.spent,4)
  up(t,'liberty')
  assert(!t.change(node('cure'),-1))
  assert(t.removeBranch(node('cure')))
  assert.equal(t.spent,3)
  t.undo()
  assert.equal(t.level(node('liberty')),1)
  assert.equal(t.dps().skillTotal,0)
})

test('継続回復・解毒・全体回復は威力に含めず、詠唱と回復数値を区別する', () => {
  for (const [id, amounts] of Object.entries({
    selfHeal:[3,4,6,8,7],heal:[2,4,6,8,3],cure:[0,0,2,3,0],groupHeal:[2,4,6,8,7]
  })) {
    amounts.forEach((amount,i) => {
      const d = detail(id,i+1)
      assert.equal(d.recovery,amount)
      assert.equal(d.recoveryTicks,id === 'heal' && i === 4 ? 5 : 1)
      assert.equal(d.dps,null)
      assert.equal(d.repeatable,false)
    })
  }
  const heal = detail('heal',5)
  assert.deepEqual([heal.name,heal.mp,heal.cast,heal.cooldown],['リニュウヒール',20,2,5])
  assert.match(heal.effect,/3秒ごと/)
  assert.match(detail('groupHeal',5).effect,/60体/)
  assert.match(detail('liberty',5).effect,/パーティ全員.*眠り/)
  assert.match(detail('cure',5).effect,/パーティ全員/)
})

test('クレリックの修正後威力。各レベルの物理・魔法、エンゼルブラストの3撃と正義の暴打の物理化', () => {
  const expected = {
    angel:[[0,100],[0,135],[0,181],[0,242],[0,390]],
    blow:[[100,100],[138,138],[180,180],[228,228],[234,234]],
    smite:[[150,190],[193,237],[240,276],[293,332],[520,0]]
  }
  const t = new SkillTree(cleric)
  for (const [id, pairs] of Object.entries(expected)) {
    const cooldown = {angel:3,blow:8,smite:10}[id]
    pairs.forEach(([physical,magic],i) => {
      const d = detail(id,i+1)
      assert(d.instant)
      assert.deepEqual([d.power-d.magicPower,d.magicPower,d.cooldown],[physical,magic,cooldown])
      up(t,id)
      const row = t.dps().skills.find(r => r.node.id === id)
      assert.equal(row.magicPower,magic)
      assert(Math.abs(row.value - (physical+magic)/cooldown) < 1e-10)
      if (id === 'smite' && i === 3) assert.equal(t.dps().skillTotal,251)
    })
  }
  assert.equal(detail('angel',5).hits,3)
  assert.equal(detail('smite',5).type,'物理攻撃')
  assert.equal(t.spent,16)
  assert.equal(t.levels.attack,1)
  assert.equal(t.dps().skillTotal,240.5)
  assert(t.change(node('smite'),-1))
  assert.equal(t.dps().skillTotal,251)
})

test('神官の永誓と深き慈悲の保護はLv.4の効果を置き換える。持続時間と未公表の上昇量を区別する', () => {
  const t = new SkillTree(cleric)
  up(t,'oath',4)
  up(t,'mercy',4)
  assert.deepEqual(t.bonuses(),{flat:{最大HP:140,防御力:280},percent:{最大HP:30,防御力:50}})
  up(t,'oath')
  up(t,'mercy')
  assert.equal(detail('oath',5).type,'パッシブ')
  assert.equal(detail('oath',5).cast,0)
  assert.deepEqual(t.bonuses(),{flat:{防御力:80,物理耐性:50},percent:{最大HP:20,防御力:20}})
  up(t,'bubble',5)
  const plan = t.raisePlan(node('charity'))
  assert.deepEqual(plan.via.map(n => n.id), ['inheritMp'])
  assert.equal(plan.cost,2)
  up(t,'charity',5)
  assert.equal(t.bonuses().flat.最大HP,390)
  assert.equal(t.bonuses().percent.防御力,55)
  assert.equal(t.bonuses().flat.毒耐性,100)
  const effects = t.statEffects()
  assert.match(effects.find(e=>e.node.id === 'bubble').note,/クリティカル耐性/)
  assert.deepEqual(t.learnedChildren(node('inheritMp')).map(n => n.id), ['charity'])
  assert.equal(effects.find(e=>e.node.id === 'mercy').duration,'3分')
  assert.equal(t.dps().factor,1)
})

test('まやかしの光は最大30体。Lv.3と4では器用の固定値と割合がともに変わる', () => {
  for (let lv = 1; lv <= 5; lv++) assert.match(detail('illusion',lv).effect,/最大30体/)
  assert.match(detail('illusion',3).effect,/器用を10と10%/)
  assert.match(detail('illusion',4).effect,/器用を20と20%/)
})

test('継承HPは平和な心の先。旧版で取得済みなら未取得の前提だけを補い、元データは残す', () => {
  const t = new SkillTree(cleric)
  assert.deepEqual(t.path(node('inheritHp')).map(n => n.id),
    ['angel','illusion','intellect','silence','peace','inheritHp'])
  const old = {levels:{angel:1,blow:1,attack:1,smite:3,inheritHp:1,illusion:4},castSpeed:150}
  assert(!t.valid(old))
  const converted = cleric.migrateSave(old)
  assert.deepEqual(converted.levels,{...old.levels,intellect:1,silence:1,peace:1})
  assert.equal(old.levels.peace,undefined)
  assert.equal(cleric.migrateSave(converted),converted)
  assert(t.apply(converted))
  assert.equal(t.castSpeed,150)
  assert.equal(t.spent,14)
  assert(!t.canLower(node('peace')))
  assert(t.canLower(node('smite')))
  assert(!t.valid(cleric.migrateSave({levels:{inheritHp:1}})))
})

test('旧版のクレリックの読込では廃止したマスだけを除き、元の構成と経路チェックを保つ', () => {
  const t = new SkillTree(cleric)
  for (const n of t.nodes) up(t,n.id,n.max)
  const current = t.snapshot()
  assert.equal(cleric.migrateSave(null),null)
  assert.equal(cleric.migrateSave(current),current)
  for (const level of [1,5]) {
    const legacy = { levels:{ ...current.levels, crusade:level } }
    const migrated = cleric.migrateSave(legacy)
    assert.deepEqual(migrated,current)
    assert.equal(legacy.levels.crusade,level)
    t.reset()
    assert(t.apply(migrated))
    assert.equal(t.spent,84)
    assert.equal(t.level(node('charity')),5)
    assert.equal(t.dps().skillTotal,240.5)
    t.undo()
    assert.equal(t.spent,0)
  }
  assert(!t.valid(cleric.migrateSave({levels:{crusade:1,unknown:1}})))
  assert(!t.valid(cleric.migrateSave({levels:{crusade:1,charity:1}})))
})

test('全マス84 SPの保存、リセットと復元。ほかの職業の試算条件を引き継がない', () => {
  const t = new SkillTree(cleric)
  for (const n of t.nodes) up(t,n.id,n.max)
  assert.equal(t.spent,84)
  assert.equal(t.dps().skillTotal,240.5)
  assert.equal(t.dps().skills.length,3)
  assert.deepEqual(t.bonuses(),{
    flat:{最大HP:690,防御力:80,精神:80,最大MP:80,知力:40,攻撃力:40,物理耐性:50,毒耐性:100},
    percent:{最大HP:20,防御力:55}
  })
  const saved = t.snapshot()
  assert.deepEqual(Object.keys(saved),['levels'])
  t.reset()
  assert.equal(t.spent,0)
  assert(!t.apply({levels:{angel:1,blow:1,smite:1}}))
  assert(!t.apply({levels:{angel:6}}))
  assert(!t.apply({levels:{fire:2}}))
  assert(t.apply(saved))
  assert.equal(t.spent,84)
  assert.equal(t.dps().skillTotal,240.5)
  assert(!t.setMaxHits(true))
  assert(!t.setWaitForCast(true))
  assert(!t.setLowHp(true))
})
