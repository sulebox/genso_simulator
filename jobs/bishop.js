// 基本値はGameWith NFT p6007。フラッシュヒール、再生の風、[継承]知力まで。
const bishop = (() => {
  const statArt = {
    最大HP:['assets/cleric-stats.svg',1], 精神:['assets/cleric-stats.svg',2],
    最大MP:['assets/wizard-stats.svg',0], 知力:['assets/wizard-stats.svg',1]
  }
  function stat(id, parent, x, y, key, amount, inherited = false) {
    const [atlas, icon] = inherited ? ['assets/skills-ink.svg',14] : statArt[key]
    return { id, parent, x, y, icon, atlas, stat:key, amount, inherited, max:1, type:'パッシブ',
      name:(inherited ? '[継承]' : '') + key.replace('最大','') + '+' + amount,
      effect:key + 'が' + amount + '上がります。' + (inherited ? '転職後も効果が続きます。' : 'ビショップの間は常に有効です。') }
  }
  const recovery = [2,4,6,8], selfTicks = [3,4,5,6,5], windTicks = [10,12,14,16,10]
  const resists = ['毒耐性','沈黙耐性','麻痺耐性']
  const vital = [10,15,20,25,30]
  const arrow = { type:'魔法攻撃', magical:true }
  const nodes = [
    // 外周の回復魔法。回復はスキル表の1回あたりの数値。
    { id:'healing', parent:'root', x:362, y:390, icon:0, type:'回復',
      name:'ヒーリング', finalName:'ハイヒーリング', recovery:[...recovery,12],
      mp:[14,17,20,24,33], cast:[2,2.7,3.4,4.1,7], cooldown:[2,2,2,2,0],
      effect:'自分か味方1人のHPを回復します。' },
    stat('inheritMp','healing',210,308,'最大MP',40,true),
    { id:'selfRecover', parent:'inheritMp', x:296, y:143, icon:1, type:'回復', strength:1,
      name:'セルフリカバー', finalName:'マインドリフレッシュ', recovery:[1,2,3,4,'最大MPの3%'], recoveryTicks:selfTicks,
      mp:[25,29,33,38,45], cooldown:[10,10,10,10,60],
      effect:i => (10-i) + '秒おきに自分のHPを回復します。効果は計' + selfTicks[i] + '回です。',
      finalEffect:'15秒ごとに自分の最大MPの3%を回復します。全5回で最大MPの15%分になります。' },
    { id:'wideHeal', parent:'selfRecover', x:500, y:50, icon:2, type:'回復',
      name:'ワイドヒール', finalName:'グレートワイドヒール', recovery:[...recovery,11],
      mp:[24,32,41,50,66], cast:[2,3,4,5,9], cooldown:[3,3,3,3,0],
      effect:'自分を含むパーティ全員のHPを回復します。' },
    { id:'flashHeal', parent:'wideHeal', x:724, y:143, icon:3, type:'回復',
      name:'フラッシュヒール', finalName:'破戒 インスタントラブ', recovery:[5,7,9,11,14],
      mp:[60,64,69,73,90], cast:[0,0,0,0,5], cooldown:[30,30,30,30,0],
      effect:'詠唱なしで味方1人のHPをすぐに回復します。',
      finalEffect:'5秒間の詠唱で味方1人のHPを回復します。再使用待ちはありません。' },
    { id:'wind', parent:'flashHeal', x:806, y:310, icon:4, type:'回復', strength:1,
      name:'再生の風', finalName:'ライフストリーム', recovery:[1,2,3,4,5], recoveryTicks:windTicks,
      mp:[99,110,121,132,138], cast:[4,4.4,4.8,5.2,5], cooldown:60,
      effect:i => '自分と仲間のHPを' + windTicks[i] + '回に分けて回復します。' +
        (i === 4 ? '効果中は最大HPも200と10%上がります。' : ''),
      statBonus:i => i === 4 ? {duration:'効果中',flat:{最大HP:200},percent:{最大HP:10}} : null },

    // 内側の精神と蘇生。蘇生時の追加効果は蘇生した味方に付く。
    stat('spirit','root',500,322,'精神',40),
    stat('spiritLeft','spirit',361,248,'精神',40),
    stat('inheritSpirit','spiritLeft',500,161,'精神',40,true),
    { id:'revive', parent:'inheritSpirit', x:641, y:248, icon:5, type:'蘇生', finalType:'自動蘇生',
      name:'蘇生', finalName:'復活の聖刻', strength:[0,0,0,0,2],
      mp:[132,143,154,176,165], cast:[5,5.5,6,7,5], cooldown:[0,0,0,0,30],
      effect:i => '味方1人を蘇生します。' + (i >= 1 ? '蘇生した味方は1分間、10秒ごとにHPが回復します。' : '') +
        (i >= 2 ? '物理属性耐性も20上がります。' : '') + (i === 3 ? 'MPを最大値の25%分回復します。' : ''),
      finalEffect:'味方1人に5分間の加護を与えます。効果中に倒れると1度だけ自動で蘇生します。' },

    // 左の攻撃魔法。ホーリーアローはLv.5で詠唱なしに変わる。
    stat('intellect','root',353,548,'知力',40),
    { id:'holyArrow', parent:'intellect', x:225, y:657, icon:6, ...arrow,
      name:'ホーリーアロー', finalName:'破戒 ブラッドアロー', power:[283,340,408,490,569],
      mp:[21,24,26,28,36], cast:[3,3.2,3.4,3.6,0], cooldown:[0,0,0,0,15],
      effect:'命中補正+20。遠くの敵にも届く光属性の矢を放ちます。',
      finalEffect:'命中補正+30。自分の生命を使い、詠唱なしで長射程の火属性の熱線を放ちます。' },
    stat('intellectLeft','holyArrow',225,458,'知力',40),
    { id:'cage', parent:'intellectLeft', x:93, y:574, icon:7, type:'足止め', finalType:'弱体化', magical:true,
      name:'グリムケージ', finalName:'破戒 ダークプリズン', power:[735,882,882,1059,1270],
      mp:[18,22,22,28,79], cast:[2,2,2,2,4], cooldown:[38,38,30,30,30],
      effect:'光の檻で敵を30秒間足止めし、檻が消えるときに光属性ダメージを与えます。',
      finalEffect:'闇の檻で敵の攻撃速度を15秒間30%下げ、檻が消えるときに闇属性ダメージを与えます。' },
    { id:'divineArrow', parent:'cage', x:93, y:432, icon:8, ...arrow,
      name:'ディバインアロー', finalName:'破戒 コラプトアロー', power:[598,718,862,1034,1255],
      mp:[48,54,61,68,78], cast:[4,4.4,4.8,5.2,6],
      effect:'命中補正+10。光を集めた矢で、遠くの敵に光属性ダメージを与えます。',
      finalEffect:'命中補正+15。自分の生命を代償に、遠くの敵へ闇属性の矢を放ちます。' },

    // 右の防御と強化。Lv.5では両スキルとも防御力上昇がなくなる。
    stat('hp','root',653,542,'最大HP',40),
    { id:'protection', parent:'hp', x:758, y:458, icon:9, type:'強化魔法', strength:1,
      name:'プロテクション', finalName:'ソマト プロテクター', mp:[16,18,20,22,28], cast:2,
      effect:i => '10分間、対象の防御力が5%上がります。' + (i ? resists.slice(0,i).join('・') + 'も' + (i > 1 ? '各' : '') + '30上がります。' : ''),
      finalEffect:'10分間、対象の毒・沈黙・麻痺への耐性が各60上がります。',
      statBonus:i => ({duration:'10分',percent:i < 4 ? {防御力:5} : {},
        flat:Object.fromEntries(resists.slice(0,i).map(key => [key,i === 4 ? 60 : 30]))}) },
    stat('mp','protection',758,644,'最大MP',40),
    { id:'vitalGuard', parent:'mp', x:929, y:458, icon:10, type:'強化魔法', strength:1,
      name:'バイタルガード', finalName:'バイタルブースト', mp:[42,51,60,69,77], cast:[2,4,6,8,10],
      effect:i => '10分間、自分と仲間の最大HPと防御力が各' + vital[i] + '%上がります。',
      finalEffect:'10分間、自分と仲間の最大HPが30%上がります。HPが50%未満（火事場）になると最大HPの10%分を回復します。この回復は10秒に1回までです。',
      statBonus:i => ({duration:'10分',percent:{最大HP:vital[i],...i < 4 && {防御力:vital[i]}},
        note:i === 4 ? 'HP50%未満（火事場）で最大HPの10%分を回復（10秒に1回まで）。' : ''}) },

    // 下の沈黙治療と知力の継承
    { id:'cureSilence', parent:'root', x:500, y:602, icon:11, type:'沈黙治癒', finalType:'強化魔法',
      name:'キュアサイレンス', finalName:'秘儀の聖域', strength:[0,0,0,0,2],
      mp:[9,9,9,14,17], cooldown:[10,8,6,6,6],
      effect:i => '対象の沈黙を解除します。' + (i === 3 ? '解除後8秒間は沈黙耐性が100上がります。' : '') + '自分が沈黙中は使えません。',
      finalEffect:'12秒間、対象が沈黙を完全に防げるようにします。',
      statBonus:i => i === 3 ? {duration:'解除後8秒',flat:{沈黙耐性:100}} :
        i === 4 ? {duration:'12秒',note:'沈黙を完全に防ぎます。'} : null },
    stat('inheritInt','cureSilence',500,729,'知力',150,true)
  ]
  return {
    id:'bishop', name:'ビショップ', english:'BISHOP', dpsMode:'bestCast',
    portrait:'assets/bishop-sketch.png', atlas:'assets/bishop-ink.svg',
    root:{id:'root',x:500,y:462,name:'ビショップ',icon:15},
    stats:['最大HP','精神','知力','最大MP','防御力',...resists],
    summaryStats:['最大MP','防御力',...resists],
    minWidth:900, minHeight:720, minNarrowWidth:430, narrowRatio:1.64,
    leftControls:['healing','spiritLeft','wind','intellect','hp','protection','vitalGuard','mp'],
    narrowLeftControls:['flashHeal','wind','revive','spirit','mp','hp','vitalGuard','protection'],
    narrow:{
      root:[500,428],healing:[267,354],inheritMp:[132,274],selfRecover:[193,149],
      wideHeal:[500,50],flashHeal:[799,149],wind:[864,287],
      spirit:[500,319],spiritLeft:[342,237],inheritSpirit:[500,157],revive:[659,237],
      intellect:[310,519],holyArrow:[286,719],intellectLeft:[203,631],cage:[122,554],divineArrow:[122,443],
      hp:[707,526],protection:[763,391],mp:[759,639],vitalGuard:[878,477],
      cureSilence:[498,599],inheritInt:[603,717]
    },
    nodes:nodes.map(n => ({max:5,cast:0,cooldown:0,...n}))
  }
})()
if (typeof module !== 'undefined') module.exports = bishop
