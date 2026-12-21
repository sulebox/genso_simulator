// GameWith NFT p6018 と共有の威力修正表「日本語」114～125行。
// 「最強目指してコツコツと」まで。攻撃の power は通常時の最少ヒット合計。
const monk = (() => {
  const icons = {
    最大HP:['assets/cleric-stats.svg',1], 精神:['assets/cleric-stats.svg',2],
    最大MP:['assets/wizard-stats.svg',0], 攻撃力:['assets/skills-ink.svg',12],
    速さ:['assets/skills-ink.svg',13], 器用:['assets/monk-ink.svg',12]
  }
  function stat(id, parent, x, y, key, inherited = false) {
    const [atlas, icon] = inherited ? ['assets/skills-ink.svg',14] : icons[key]
    const amount = inherited && key === '精神' ? 150 : 40
    return {id,parent,x,y,icon,atlas,stat:key,amount,inherited,max:1,type:'パッシブ',
      name:(inherited ? '[継承]' : '') + key.replace('最大','') + '+' + amount,
      effect:key + 'が' + amount + '上がります。' + (inherited ? '転職後も効果が続きます。' : 'モンクの間は常に有効です。')}
  }

  const attack = {type:'物理攻撃'}
  const stance = {type:'強化魔法',stance:true,strength:1,cooldown:10,mp:[14,16,18,20,26]}
  const focus = [300,400,500,600,700], mana = [200,230,260,290,320]
  const defense = [20,30,40,50,60], resistance = [25,35,45,60,80], speed = [30,35,40,45,50]
  const wolf = [100,110,120,130,130], minHits = [2,2,5,5,5], maxHits = [9,9,9,11,11]
  const nodes = [
    // 上の回復・継承の枝
    { id:'meditate', parent:'root', x:356,y:221,icon:0,
      name:'瞑想',finalName:'チャクラ精練',type:'回復',finalType:'MP回復',
      recovery:[1,1,3,3,0],mp:0,cooldown:[60,48,48,39,39],
      effect:'効果が解除されなければ、8秒後に自分のHPを回復します。自動攻撃中はバーストゲージもわずかに増えます。',
      finalEffect:'効果が解除されなければ、8秒後に最大MPの10%を回復します。自動攻撃中はバーストゲージも少し増えます。' },
    stat('spirit','meditate',356,94,'精神'),
    { id:'qigong',parent:'spirit',x:500,y:53,icon:1,type:'回復',
      name:'気功',finalName:'錬精気功',recovery:[2,4,6,8,5],mp:[10,14,17,20,20],
      cast:[3,3,4,4,4],cooldown:[7,7,7,8,8],
      effect:i => '対象のHPを回復します。' + (i === 4 ? '対象の最大MPの5%を回復した後、自分のMPを3%失います。' : '') +
        '詠唱中も通常攻撃でき、自動攻撃中はバーストゲージが少し増えます。' },
    { id:'palm',parent:'qigong',x:647,y:101,icon:2,type:'回復',
      name:'気脈掌',finalName:'気脈天泉掌',recovery:[3,5,7,9,6],
      mp:[30,33,33,37,39],cooldown:[30,30,24,24,24],
      effect:i => '対象のHPを即座に回復します。' + (i === 4 ? '沈黙と麻痺も解除します。' : '') +
        '自動攻撃中はバーストゲージが増えます。' },
    stat('inheritSpirit','palm',647,233,'精神',true),

    // 右の攻撃の枝
    { id:'fist',parent:'root',x:647,y:389,icon:3,...attack,
      name:'鉄拳',finalName:'金剛拳',power:[190,248,270,351,208],
      cooldown:[10,10,8,8,3],mp:[13,16,16,19,8],
      effect:i => '命中補正+' + (i === 4 ? 50 : 20) + '。精神を集中し、敵1体に物理属性の一撃を放ちます。' },
    stat('attack','fist',778,451,'攻撃力'),
    stat('mp','attack',915,386,'最大MP'),
    { id:'tiger',parent:'mp',x:909,y:531,icon:4,...attack,
      name:'虎砲',finalName:'猛虎砲',power:[196,243,299,365,410],stealthHits:[1,1],
      cooldown:8,mp:[16,19,22,27,33],
      effect:'命中補正+10。敵1体に強烈な物理属性の一撃を放ちます。',
      finalEffect:'威力410の物理属性攻撃です。隠密中に放つと、さらにもう1回攻撃します。' },
    stat('inheritMp','tiger',785,600,'最大MP',true),
    { id:'wolf',parent:'inheritMp',x:663,y:688,icon:5,...attack,
      name:'聖魔群狼拳',finalName:'魔狼千牙拳',mp:[32,36,39,42,48],cooldown:[27,27,22,22,22],
      power:wolf.map((hit,i) => hit * minHits[i]),hits:minHits,stealthHits:[2,4],
      extra:wolf.map((hit,i) => ({power:hit*maxHits[i],hits:maxHits[i]})),
      effect:i => '1発の威力は' + wolf[i] + (i === 0 ? '（推定）' : '') + '。魔属性の物理攻撃を' + minHits[i] + '～' + maxHits[i] +
        '回繰り出します。' + (i === 4 ? '隠密中はさらに2～4回ヒットします。' : '') },

    // 左の速さから、器用とかまえ、HPと幽隔に分岐
    stat('speed','root',356,389,'速さ'),
    stat('dex','speed',216,469,'器用'),
    { id:'sky',parent:'dex',x:216,y:278,icon:6,...stance,
      name:'天のかまえ',finalName:'共天一体',
      effect:i => '30秒間、腕力が' + focus[i] + '、最大MPが' + mana[i] + '上がり、状態異常への耐性が下がります。',
      statBonus:i => ({duration:'30秒',flat:{腕力:focus[i],最大MP:mana[i]},note:'状態異常への耐性が低下'}) },
    { id:'earth',parent:'dex',x:84,y:278,icon:7,...stance,
      name:'地のかまえ',finalName:'共地一体',
      effect:i => '30秒間、攻撃を犠牲にしてガード値を100、防御力を' + defense[i] + '%上げます。',
      statBonus:i => ({duration:'30秒',flat:{ガード値:100},percent:{防御力:defense[i]},note:'攻撃が低下'}) },
    { id:'human',parent:'dex',x:84,y:411,icon:8,...stance,
      name:'人のかまえ',finalName:'共人一体',
      effect:i => '30秒間、防御を犠牲にして精神を' + focus[i] + '上げます。',
      statBonus:i => ({duration:'30秒',flat:{精神:focus[i]},note:'防御が低下'}) },
    { id:'tortoise',parent:'dex',x:84,y:549,icon:9,...stance,
      name:'玄武のかまえ',finalName:'玄武鏡鳴',
      effect:i => '30秒間、回避値が大きく下がる代わりに物理耐性が' + resistance[i] +
        '上がり、物理攻撃に反撃します。器用とスキルレベルが高いほど反撃しやすくなります。',
      statBonus:i => ({duration:'30秒',flat:{物理耐性:resistance[i]},note:'回避値が大きく低下。物理攻撃に反撃'}) },
    { id:'dragon',parent:'dex',x:216,y:612,icon:10,...stance,
      name:'青龍のかまえ',finalName:'青龍鏡鳴',
      effect:i => '30秒間、速さが' + speed[i] + '%上がり、回避値も上がります。物理以外の各属性耐性は100下がります。',
      statBonus:i => ({duration:'30秒',percent:{速さ:speed[i]},flat:{物理以外の各属性耐性:-100},note:'回避値が上昇'}) },
    stat('hp','speed',356,526,'最大HP'),
    { id:'veil',parent:'hp',x:383,y:675,icon:11,type:'隠密',strength:1,
      name:'幽隔',finalName:'世離浮虚',mp:18,cooldown:[30,24,19,15,15],
      effect:'6秒間、対象を隠密状態にして敵の狙いを外します。スキルを使うと隠密が解けます。',
      finalEffect:'4秒間、対象を隠密状態にして敵の狙いを外します。効果中は行動しても隠密が続きます。' },
    stat('inheritHp','veil',515,732,'最大HP',true)
  ]
  return {
    id:'monk',name:'モンク',english:'MONK',hitCondition:true,stealthCondition:true,
    portrait:'assets/monk-sketch.png',atlas:'assets/monk-ink.svg',
    root:{id:'root',name:'モンク',x:500,y:307,icon:15},
    stats:['腕力','精神','速さ','最大HP','最大MP','攻撃力','器用','防御力','ガード値','物理耐性','物理以外の各属性耐性'],
    summaryStats:['最大HP','最大MP','攻撃力','器用','防御力','ガード値','物理耐性'],
    minWidth:862,minHeight:697,minNarrowWidth:410,narrowRatio:1.6,
    leftControls:['speed','hp','attack','mp','tiger','wolf','veil','dragon'],
    narrowLeftControls:['meditate','spirit','palm','inheritSpirit','fist','mp','tiger','wolf','inheritMp','inheritHp','veil'],
    narrow:{
      root:[533,293],meditate:[307,207],spirit:[292,103],qigong:[503,50],palm:[744,110],inheritSpirit:[744,211],
      fist:[707,404],attack:[727,500],mp:[897,399],tiger:[881,581],inheritMp:[783,668],wolf:[644,726],
      speed:[351,406],dex:[303,492],sky:[302,307],earth:[115,300],human:[115,414],
      tortoise:[118,577],dragon:[181,681],hp:[511,514],veil:[488,619],inheritHp:[434,732]
    },
    nodes:nodes.map(n => ({max:5,cast:0,...n}))
  }
})()
if (typeof module !== 'undefined') module.exports = monk
