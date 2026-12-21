// エレナイR skill-dragbuster と、12月13日修正表「日本語」128〜159行。
// 共有の再使用待ちが記載されるのはLv.1〜4。Lv.5は個別に扱う。
const dragBuster = (({tree,stat}) => {
  const gun = {type:'魔法攻撃',magical:true,sharedGun:true}
  const bulletCD = [4,6,6,6,16]
  const buster = {...gun,cast:[1,.8,.6,.4,0],cooldown:[4.5,4.7,4.9,5.1,20]}
  const chance = i => i < 2 ? '低確率' : '一定の確率'
  const frost = i => `水属性で攻撃します。${chance(i)}で11秒間、移動速度を下げ、速さを半減させます。`
  const shock = seconds => i => `風属性で攻撃します。${chance(i)}で敵を${seconds}秒間麻痺させます。`
  const slow = [50,70,70,80,90], resistance = [0,0,50,100,100]
  const shield = [5,10,15,20,30], element = [30,45,60,75,80], mystic = [30,40,50,60,65]
  const huntAttack = [10,13,13,16,15], huntInt = [200,230,230,260,250]
  function barrier(elements, values, extra) {
    return {type:'強化魔法',stance:true,cooldown:5,strength:1,mp:[9,13,16,19,22],
      effect:i => `3分間、対象の${elements.join('・')}耐性がそれぞれ${values[i]}上がります。` +
        (i === 4 ? Object.entries(extra).map(([key,val])=>key+'+'+val).join('、')+'の効果も付きます。' : ''),
      statBonus:i => ({duration:'3分',flat:{
        ...Object.fromEntries(elements.map(key=>[key+'耐性',values[i]])), ...i === 4 && extra}})}
  }
  const nodes = [
    {id:'frostBullet',parent:'root',x:375,y:312,icon:0,...gun,
      name:'フロストバレット',finalName:'フリーズショット',power:[137,169,174,217,260],
      cooldown:bulletCD,mp:[10,13,15,17,20],effect:frost,
      finalEffect:'水属性で攻撃します。続く攻撃も水属性なら「ブラッドフリーズショット」で敵の現在HPを1%削ります。'},
    {id:'voltecBullet',parent:'frostBullet',x:234,y:254,icon:1,...gun,
      name:'ボルテクバレット',finalName:'エナジーパルスショット',power:[166,205,211,262,315],
      cooldown:bulletCD,mp:[13,16,19,22,28],effect:i => shock(i ? 5 : 7)(i),
      finalEffect:'風属性で攻撃します。次のスキルか通常攻撃も風属性なら「ボルテクチャージ」で与えたダメージの1%分のMPを回復します。'},
    stat('int','voltecBullet',281,150,'知力'),
    {id:'frostBuster',parent:'int',x:406,y:142,icon:2,...buster,
      name:'フロストバスター',finalName:'サブ-ゼロショット',power:[520,643,661,824,989],
      mp:[40,47,53,61,70],effect:frost},
    {id:'voltecBuster',parent:'frostBuster',x:666,y:91,icon:3,...buster,
      name:'ボルテクバスター',finalName:'ラジアータショット',power:[680,840,865,1077,1293],
      mp:[53,60,66,74,83],effect:shock(7)},
    {id:'voltecBlast',parent:'voltecBuster',x:547,y:46,icon:4,...gun,
      name:'ボルテクブラスト',finalName:'ニンブルテック',power:[676,835,860,1070,1102],
      cast:[4,5,6,7,0],cooldown:[6,5,3,2,19],mp:[54,64,64,74,90],
      effect:'風属性で攻撃し、1分間、敵の魔耐性と水耐性をそれぞれ30下げます。',
      finalEffect:'風属性で攻撃し、詠唱速度が70上がります。次のスキルを使うか30秒経過すると効果が切れます。',
      statBonus:i => i === 4 ? {duration:'次の1回・最長30秒',flat:{詠唱速度:70}} : null},

    stat('mp','root',641,318,'最大MP'),
    {id:'magiBreath',parent:'mp',x:760,y:283,icon:5,...gun,
      name:'マギブレス',finalName:'悪滅の魔弾',power:[378,468,578,719,864],cast:[2,1.6,1.2,.8,0],
      cooldown:[4,4.4,4.8,5.2,20],mp:[26,30,35,39,44],effect:'銃から魔炎を放ち、魔属性ダメージを与えます。'},
    stat('mpRight','magiBreath',919,237,'最大MP'),
    {id:'magiBlaze',parent:'mpRight',x:804,y:126,icon:6,...gun,
      name:'マギブレイズ',finalName:'亡竜の魔弾',power:[768,925,1114,1352,1581],cast:[4,3,2,1,0],
      cooldown:[4,5,6,7,30],mp:[55,65,75,85,97],effect:'強力な魔炎を放って魔属性ダメージを与えます。'},
    stat('inheritMp','magiBlaze',574,222,'最大MP',40,true),
    {id:'chaos',parent:'mpRight',x:906,y:390,icon:7,...gun,
      name:'カオティックブラスト',finalName:'エレメントブラスター',power:[840,1038,1068,1331,1597],
      cast:[6,7,8,9,12],cooldown:[6,5,4,3,0],mp:[66,77,88,99,110],
      effect:i => `闇属性で攻撃します。毒、沈黙、風・闇耐性の低下がそれぞれ${chance(i)}で発生します。`,
      finalEffect:'闇属性で攻撃し、10秒間、物理・魔・火・水・風・土・光・闇の耐性を各50下げます。'},

    stat('spirit','root',241,395,'精神'),
    {id:'vital',parent:'spirit',x:85,y:395,icon:8,type:'回復',sharedGun:true,
      name:'バイタルブレス',finalName:'バイタルショット',recovery:[2,4,6,8,10],
      cooldown:[4,5,6,7,20],mp:[26,29,32,36,41],effect:'対象のHPを即座に回復します。'},
    {id:'freeze',parent:'vital',x:76,y:243,icon:9,type:'弱体化',sharedGun:true,
      name:'フリーズブレス',finalName:'モータルフリーズ',cooldown:[2,2,2,2,8],mp:[8,10,14,16,22],
      delayed:[0,0,0,0,200],
      effect:i => `${i ? 20 : 15}秒間、敵を足止めし、速さとガード値を${slow[i]}%下げます。` +
        (resistance[i] ? `物理耐性も${resistance[i]}下げます。` : '') +
        '攻撃を受けると解除されます。' + (i === 4 ? '解除時に威力200のダメージを与えます。' : '')},
    stat('inheritInt','vital',90,498,'知力',150,true,true),

    stat('hp','root',377,467,'最大HP'),
    {id:'armor',parent:'hp',x:255,y:529,icon:10,name:'バスターシールド',finalName:'レストアシールド',
      type:'強化魔法',cooldown:5,mp:[7,9,11,14,28],strength:[1,1,2,2,2],
      effect:i => `10分間、防御力と最大HPがそれぞれ${shield[i]}%上がります。`,
      finalEffect:'1分間、最大HPが30%上がり、6秒ごとにHPが回復します。',
      statBonus:i => ({duration:i === 4 ? '1分' : '10分',percent:{最大HP:shield[i],...i !== 4 && {防御力:shield[i]}}})},
    stat('hpLeft','armor',122,653,'最大HP'),
    {id:'ground',parent:'hpLeft',x:263,y:713,icon:11,name:'グランドシールド',finalName:'グランドユニゾン',
      ...barrier(['土','火'],element,{防御力:250})},
    stat('inheritMpLower','armor',512,529,'最大MP',40,true),
    {id:'wind',parent:'inheritMpLower',x:411,y:614,icon:12,name:'ウィンドシールド',finalName:'ウィンドユニオン',
      ...barrier(['風','水'],element,{速さ:100})},
    {id:'mystic',parent:'wind',x:557,y:679,icon:13,name:'ミスティックシールド',finalName:'ミスティックユニゾン',
      ...barrier(['闇','光','魔'],mystic,{知力:50,精神:50}),mp:[14,18,22,27,31]},
    {id:'hunt',parent:'mystic',x:761,y:709,icon:14,name:'狩猟の刻',finalName:'闘氣覚醒',modifiesDps:true,
      type:'強化魔法',strength:2,cast:[4,4,3,3,3],cooldown:[180,180,150,150,150],mp:[84,88,88,93,99],
      effect:i => `${i < 2 ? 2 : 3}分間、パーティー全員の攻撃力が${huntAttack[i]}%、知力が${huntInt[i]}上がります。` +
        (i === 4 ? '自動攻撃中は定期的にバーストゲージが増えます。' : ''),
      statBonus:i => ({duration:i < 2 ? '2分' : '3分',flat:{知力:huntInt[i]},percent:{攻撃力:huntAttack[i]}})}
  ]
  return tree({
    id:'dragBuster',name:'ドラグバスター',english:'DRAG BUSTER',center:[500,393],
    portrait:'assets/dragBuster-sketch.png',atlas:'assets/dragBuster-ink.svg',minWidth:1020,minHeight:810,
    dpsMode:'bestCast',exclusiveAtMax:true,stanceLabel:'属性盾',
    // 魔導銃の威力はそのまま。狩猟の刻の攻撃力上昇は通常攻撃に適用する。
    normalAttackBonus:levels => huntAttack[levels.hunt - 1] || 0,
    stats:['知力','精神','最大HP','最大MP','攻撃力','防御力','速さ','詠唱速度','火耐性','土耐性','水耐性','風耐性','闇耐性','光耐性','魔耐性'],
    summaryStats:['最大MP','攻撃力','防御力','速さ','詠唱速度'],
    leftControls:['mpRight','chaos','mp','spirit','hp','voltecBlast'],
    minNarrowWidth:475,narrowRatio:1.88,
    narrowLeftControls:['chaos','mpRight','mp','magiBreath','magiBlaze','hunt','mystic','int','ground'],
    narrow:{
      root:[521,423],frostBullet:[378,323],voltecBullet:[140,260],int:[295,194],frostBuster:[320,123],
      voltecBuster:[581,87],voltecBlast:[849,63],mp:[682,340],magiBreath:[710,277],mpRight:[904,248],
      magiBlaze:[868,160],inheritMp:[581,201],chaos:[871,423],spirit:[300,414],vital:[125,422],
      freeze:[139,336],inheritInt:[134,511],hp:[344,532],armor:[304,614],hpLeft:[90,630],ground:[235,721],
      inheritMpLower:[651,522],wind:[569,608],mystic:[847,692],hunt:[596,739]
    }
  }, nodes)
})(typeof module !== 'undefined' ? require('./dragons.js') : dragonSkills)
if (typeof module !== 'undefined') module.exports = dragBuster
