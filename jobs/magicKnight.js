// GameWith NFT p6750。攻撃6種のLv.2以降は共有の威力修正表「日本語」H89:I112を優先。
// power は1体への全ヒットの合計。魔属性の物理攻撃と魔法攻撃は別々に集計する。
const magicKnight = (() => {
  const statArt = {
    最大HP:['assets/cleric-stats.svg',1], 最大MP:['assets/wizard-stats.svg',0],
    知力:['assets/wizard-stats.svg',1], 攻撃力:['assets/skills-ink.svg',12],
    防御力:['assets/fighter-ink.svg',14]
  }
  function stat(id, parent, x, y, key, amount, inherited = false) {
    const [atlas, icon] = inherited ? ['assets/skills-ink.svg',14] : statArt[key]
    return { id, parent, x, y, icon, atlas, stat:key, amount, inherited, max:1, type:'パッシブ',
      name:(inherited ? '[継承]' : '') + key.replace('最大','') + '+' + amount,
      effect:key + 'が' + amount + '上がります。' + (inherited ? '転職後も効果が続きます。' : 'マジックナイトの間は常に有効です。') }
  }
  function hybrid(physical, magicPower) {
    return {type:'物理・魔法攻撃', power:physical.map((p,i) => p + magicPower[i]), magicPower}
  }
  const arrows = hybrid([100,165,180,260,325],[250,316,344,429,494])
  function arrow(id, parent, x, y, icon, name, finalName, element, weakness, last) {
    const damage = element + '属性の矢で物理と魔法のダメージを与え、'
    return { id, parent, x, y, icon, name, finalName, ...arrows,
      mp:[24,27,30,33,39], cooldown:[10,10,10,10,12],
      effect:i => damage + [15,10,15,15][i] + '秒間、敵の' + weakness + '耐性を' + [50,50,70,70][i] + '下げます。',
      finalEffect:damage + '15秒間、敵の' + last + '下げます。' }
  }
  function wave(hitPower, hits) {
    return { type:'魔法攻撃', magical:true, cast:2, cooldown:30, hits,
      power:hitPower.map((p,i) => p * hits[i]) }
  }
  const elementalBoost = [30,30,100,100,250]
  const bodyBoost = [30,30,80,80,250]
  const earthDefense = [100,100,240,240,800]
  const resist = [40,80,80,80], mpReturn = [7,7,7,30,30]
  function ward(id, parent, x, y, icon, title, element, boosts) {
    const resistance = element + '耐性'
    const duration = i => i === 4 ? '30秒' : '5分'
    const recovery = i => element + '属性のダメージを受けるたびにMPが' + mpReturn[i] + '回復します。'
    const nearImmune = element + '属性のダメージをほぼ防ぎます。'
    function flat(i) {
      const values = i === 4 ? {} : {[resistance]:resist[i]}
      for (const [key, amounts] of Object.entries(boosts)) {
        if (amounts[i]) values[key] = amounts[i]
      }
      return values
    }
    return { id, parent, x, y, icon, type:'強化魔法', strength:1, cast:2, cooldown:[10,10,10,10,30],
      name:title + 'の守り', finalName:title + 'の精霊の加護',
      mp:element === '土' ? [18,20,22,27,33] : [9,11,14,16,22],
      effect:i => duration(i) + '間、対象の' + Object.entries(flat(i)).map(([key,v]) => key + 'が' + v).join('、') +
        '上がります。' + (i === 4 ? nearImmune : '') + recovery(i),
      statBonus:i => ({duration:duration(i), flat:flat(i), note:(i === 4 ? nearImmune : '') + recovery(i)}) }
  }
  const guard = [10,15,20,25,20]
  const nodes = [
    // 左上の火属性と魔波
    arrow('fireArrow','root',362,350,0,'ファイアーアロー','メルトアロー','火','水','物理耐性を50'),
    ward('fireWard','fireArrow',213,289,1,'炎','火',{知力:elementalBoost}),
    stat('attack','fireWard',87,351,'攻撃力',40),
    stat('intellect','attack',87,236,'知力',40),
    { id:'wave', parent:'intellect', x:293, y:165, icon:2, name:'マジックウェイブ', finalName:'ブレイクウェイブ',
      ...wave([32,43,47,61,133],[6,6,8,8,4]), mp:[16,19,22,26,31],
      effect:'魔属性の連続攻撃を当て、一定時間、敵の精神と知力を各40下げます。',
      finalEffect:'魔属性の攻撃を4回当てます。命中するたびに、一定確率で強度1以下の強化魔法を1つ解除します。' },
    stat('inheritHp','wave',378,68,'最大HP',300,true),

    // 右上の風属性とマジックスラスト
    stat('mp','root',621,352,'最大MP',40),
    arrow('thunderArrow','mp',772,257,3,'サンダーアロー','インパルスアロー','風','火','クリティカル耐性を30%'),
    ward('windWard','thunderArrow',923,342,4,'風','風',{速さ:elementalBoost}),
    { id:'surge', parent:'windWard', x:877, y:140, icon:5, name:'マジックサージ', finalName:'マジックサイフォン',
      ...wave([48,64,70,91,200],[7,7,9,9,5]), mp:[29,33,38,42,45],
      effect:'魔属性の連続攻撃を当て、一定時間、敵の精神と知力を各80下げます。',
      finalEffect:'魔属性の攻撃を5回当て、与えたダメージの1%分のMPを回復します。' },
    stat('inheritMp','surge',715,82,'最大MP',40,true),
    { id:'thrust', parent:'inheritMp', x:575, y:58, icon:6, name:'マジックスラスト', finalName:'双穴突貫衝',
      ...hybrid([220,286,312,390,341*2],[346,458,499,650,0]), hits:[1,1,1,1,2], finalType:'物理攻撃',
      mp:[31,33,37,42,44], cooldown:[16,16,12,12,14],
      effect:i => '魔属性の物理・魔法攻撃です。' + (i < 2 ? '一定確率で' : '') + (30 + 5*i) + '秒間、敵の魔耐性を50下げます。',
      finalEffect:'魔属性の物理攻撃を2回当てます。45秒間、敵の魔耐性と物理耐性を各50下げます。' },

    // 左下の防御と土属性
    { id:'buckler', parent:'root', x:359, y:478, icon:7, type:'強化魔法', strength:1, cooldown:15,
      name:'マジカルバックラー', finalName:'マジカルガーダー', mp:[13,15,17,19,22],
      effect:i => '10分間、対象のガード値が' + guard[i] + '上がります。' + (i === 4 ? 'ガード効果も15上がります。' : ''),
      statBonus:i => ({duration:'10分',flat:{ガード値:guard[i],...i === 4 && {ガード効果:15}}}) },
    stat('defense','buckler',209,573,'防御力',80),
    stat('inheritDefense','defense',87,494,'防御力',80,true),
    { id:'consume', parent:'inheritDefense', x:209, y:688, icon:8, type:'解呪', cast:1,
      name:'コンシューム オーラ', finalName:'オーラ キュイジーヌ', mp:[8,8,11,11,15], cooldown:[14,14,14,14,20],
      effect:i => '敵にかかった強度' + (i === 4 ? 2 : 1) + '以下の強化魔法をランダムに' + (i === 3 ? 2 : 1) +
        'つ解除し、' + (i === 4 ? '' : i === 0 ? '一定確率で' : '高確率で') + '自分に吸収します。' +
        (i >= 2 ? 'HPの回復量は精神、MPの回復量は最大MPに応じて変わります。' : '') },
    ward('earthWard','consume',387,710,9,'大地','土',{防御力:earthDefense,体力:bodyBoost}),

    // 右下の弱体化と水属性
    stat('hp','root',646,478,'最大HP',40),
    { id:'vision', parent:'hp', x:775, y:538, icon:10, name:'トリックビジョン', finalName:'トリックフィールド',
      type:'弱体化', mp:22, cast:2, cooldown:60,
      effect:i => (i < 2 ? 40 : 60) + '秒間、敵のリンクを切り、ガード値・速さ' + (i ? '・器用' : '') +
        'を各' + (i === 3 ? 40 : 20) + '下げます。' + (i >= 2 ? 'より遠くの敵にも届きます。' : ''),
      finalEffect:'自分の周囲にいる最大50体の敵のリンクを切り、40秒間、ガード値・速さ・器用を各40下げます。' },
    arrow('frostArrow','vision',914,469,11,'フロストアロー','アシッドアロー','水','風','速さを30'),
    ward('waterWard','frostArrow',846,674,12,'水','水',{精神:bodyBoost,沈黙耐性:[0,0,50,50,70]}),
    stat('intellectRight','waterWard',679,715,'知力',40)
  ]
  return {
    id:'magicKnight', name:'マジックナイト', english:'MAGIC KNIGHT', optionalCasts:true,
    portrait:'assets/magicKnight-sketch.png', atlas:'assets/magicKnight-ink.svg',
    root:{id:'root',x:500,y:405,name:'マジックナイト',icon:15},
    stats:['知力','防御力','ガード値','攻撃力','最大HP','最大MP','速さ','精神','体力','ガード効果','火耐性','風耐性','水耐性','土耐性','沈黙耐性'],
    summaryStats:['攻撃力','最大HP','最大MP','速さ','精神','体力','ガード効果'],
    minWidth:920, minHeight:720, minNarrowWidth:430, narrowRatio:1.64,
    leftControls:['fireArrow','thunderArrow','windWard','surge','inheritMp','thrust','buckler','vision','frostArrow','waterWard','intellectRight'],
    narrowLeftControls:['mp','thunderArrow','windWard','surge','hp','vision','frostArrow','waterWard','intellectRight'],
    narrow:{
      root:[500,404],fireArrow:[333,313],fireWard:[326,205],attack:[105,315],
      intellect:[96,215],wave:[161,119],inheritHp:[316,43],
      mp:[646,317],thunderArrow:[657,215],windWard:[879,314],surge:[879,166],
      inheritMp:[773,69],thrust:[559,48],
      buckler:[300,495],defense:[278,594],inheritDefense:[99,455],consume:[147,687],earthWard:[376,712],
      hp:[708,504],vision:[641,600],frostArrow:[879,477],waterWard:[884,660],intellectRight:[704,730]
    },
    nodes:nodes.map(n => ({max:5,cast:0,cooldown:0,...n}))
  }
})()
if (typeof module !== 'undefined') module.exports = magicKnight
