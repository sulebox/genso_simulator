// GameWith NFT p5986。攻撃3種のLv.2以降は共有の威力修正表（日本語）を優先。
const cleric = (() => {
  const statArt = {
    最大HP:['assets/cleric-stats.svg',1], 精神:['assets/cleric-stats.svg',2],
    防御力:['assets/fighter-ink.svg',14], 攻撃力:['assets/skills-ink.svg',12],
    最大MP:['assets/wizard-stats.svg',0], 知力:['assets/wizard-stats.svg',1]
  }
  function stat(id, parent, x, y, key, amount, inherited = false) {
    const [atlas, icon] = inherited ? ['assets/skills-ink.svg',14] : statArt[key]
    return { id, parent, x, y, icon, atlas, stat:key, amount, inherited, max:1, type:'パッシブ',
      name:(inherited ? '[継承]' : '') + key.replace('最大','') + '+' + amount,
      effect:key + 'が' + amount + '上がります。' + (inherited ? '転職後も効果が続きます。' : 'クレリックの間は常に有効です。') }
  }
  const buff = { type:'強化魔法', strength:1, cast:2 }
  const oathHp = [20,40,70,100], mercyHp = [10,20,30,40], mercyDef = [50,100,150,200]
  const hpRate = [0,5,10,15], defRate = [10,15,20,25]
  const partyHp = [150,200,250,300,350], partyDef = [15,20,25,30,35]
  const hpText = (i, hp) => '最大HPが+' + hp[i] + (hpRate[i] ? 'と+' + hpRate[i] + '%' : '')
  const bubbleText = i => '物理ダメージ耐性が' + (i ? '大きく' : '') + '上がります。' +
    (i >= 2 ? 'クリティカル耐性も上がります。' : '')
  const ailments = ['麻痺','足止め','移動速度低下','眠り']
  const intDown = [10,20,20,30]
  const blow = [100,138,180,228,234]
  const smite = [150,193,240,293,520], smiteMagic = [190,237,276,332,0]
  const hybrid = { type:'物理・魔法攻撃',
    effect:'命中補正+10。物理と魔法の両方で光属性ダメージを与え、低い確率で敵を麻痺させます。' }

  const nodes = [
    // 左上の守りと強化
    { id:'oath', parent:'root', x:347, y:300, icon:0, ...buff,
      name:'神官の心得', finalName:'神官の永誓', finalType:'パッシブ',
      mp:[18,21,25,28,0], strength:[1,1,1,1,0],
      effect:i => '10分間、自分の' + hpText(i,oathHp) + '、防御力が+' + defRate[i] + '%になります。',
      finalEffect:'最大HPと防御力が常に20%ずつ上がります。',
      statBonus:i => i === 4 ? {percent:{最大HP:20,防御力:20}} :
        {duration:'10分',flat:{最大HP:oathHp[i]},percent:{最大HP:hpRate[i],防御力:defRate[i]}} },
    stat('defense','oath',347,168,'防御力',80),
    { id:'mercy', parent:'defense', x:314, y:50, icon:1, ...buff,
      name:'慈悲の心', finalName:'深き慈悲の保護', mp:[24,27,30,33,33],
      effect:i => '10分間、対象の' + hpText(i,mercyHp) + '、防御力が+' + mercyDef[i] + 'と+' + defRate[i] + '%になります。',
      finalEffect:'3分間、対象の物理属性への耐性が50上がります。',
      statBonus:i => i === 4 ? {duration:'3分',flat:{物理耐性:50}} :
        {duration:'10分',flat:{最大HP:mercyHp[i],防御力:mercyDef[i]},percent:{最大HP:hpRate[i],防御力:defRate[i]}} },
    stat('hp','mercy',183,151,'最大HP',40),
    { id:'bubble', parent:'hp', x:87, y:233, icon:2, ...buff,
      name:'守護の泡', finalName:'守護の泡壁', mp:[10,14,17,17,22], cast:0, cooldown:[8,8,8,6.5,10],
      effect:i => '光の泡で対象を守り、1分経つか攻撃を受けるまで' + bubbleText(i) +
        (i === 4 ? '泡が消えるたびに、さらに薄い泡が生まれます。' : ''),
      statBonus:i => ({duration:'最長1分',note:bubbleText(i)}) },
    stat('inheritMp','bubble',87,359,'最大MP',40,true),
    { id:'charity', parent:'inheritMp', x:214, y:285, icon:3, ...buff,
      name:'慈悲の博愛', finalName:'慈愛の奇蹟', mp:[84,88,93,97,110], strength:2, cast:[4,4.4,4.8,5.2,6],
      effect:i => (i === 4 ? '1分間' : '2分間') + '、パーティ全員の最大HPが+' + partyHp[i] +
        '、防御力が+' + partyDef[i] + '%になります。' + (i === 4 ? '毒耐性も100上がります。' : ''),
      statBonus:i => ({duration:i === 4 ? '1分' : '2分',flat:{最大HP:partyHp[i],...i === 4 && {毒耐性:100}},
        percent:{防御力:partyDef[i]}}) },

    // 右上の回復と状態異常の解除。回復の数値はゲームの表記で、実際のHP回復量とは異なる。
    { id:'selfHeal', parent:'root', x:647, y:300, icon:5, type:'回復',
      name:'セルフヒール', finalName:'リフレッシュセルフ', recovery:[3,4,6,8,7],
      mp:[15,15,18,22,20], cast:[2,2.2,3,3.8,3.3],
      effect:'自分のHPを回復します。', finalEffect:'自分のHPを回復し、同時に毒も取り除きます。' },
    stat('spirit','selfHeal',647,168,'精神',40),
    { id:'heal', parent:'spirit', x:680, y:50, icon:6, type:'回復',
      name:'ヒール', finalName:'リニュウヒール', recovery:[2,4,6,8,3], recoveryTicks:[1,1,1,1,5],
      mp:[11,15,18,22,20], cast:[5,5.5,6,6.5,2], cooldown:[0,0,0,0,5],
      effect:'自分か味方1人のHPを回復します。', finalEffect:'自分か味方1人のHPを、3秒ごとに合計5回回復します。' },
    { id:'cure', parent:'heal', x:804, y:111, icon:7, type:'治癒',
      name:'キュアポイズン', finalName:'マスキュアポイズン', recovery:[0,0,2,3,0],
      mp:[9,9,11,11,9], cooldown:[10,8,8,7,8],
      effect:i => i < 2 ? '対象の毒を取り除きます。' : '対象の毒を取り除き、HPも回復します。',
      finalEffect:'パーティ全員の毒を取り除きます。' },
    stat('mp','cure',909,209,'最大MP',40),
    stat('inheritSpirit','mp',909,323,'精神',40,true),
    { id:'liberty', parent:'inheritSpirit', x:778, y:268, icon:8, type:'治癒',
      name:'リバティ', finalName:'マスリバティ', mp:[8,8,10,13,16], cooldown:[10,8,8,8,12],
      effect:i => (i === 4 ? 'パーティ全員' : '対象') + 'の' + ailments.slice(0,[2,2,3,4,4][i]).join('・') + 'を解除します。' },
    { id:'groupHeal', parent:'inheritSpirit', x:909, y:454, icon:9, type:'回復',
      name:'グループヒール', finalName:'分け隔て無き治癒', recovery:[2,4,6,8,7],
      mp:[25,31,40,49,55], cast:[5,5.8,6.6,7.4,7],
      effect:'パーティ全員のHPを回復します。', finalEffect:'範囲内にいる味方のHPを最大60体まで回復します。パーティ外の味方にも届きます。' },

    // 下の光属性攻撃と弱体化。power は1回の発動で敵1体に与える全ヒットの合計。
    { id:'angel', parent:'root', x:497, y:546, icon:10, type:'魔法攻撃', magical:true,
      name:'エンゼルフロウ', finalName:'エンゼルブラスト', power:[100,135,181,242,130*3], hits:[1,1,1,1,3],
      mp:[7,8,9,10,13], cooldown:3,
      effect:'命中補正+30。聖なる衝撃波で、敵1体に光属性の魔法ダメージを与えます。',
      finalEffect:'威力130の光属性の衝撃波が3回当たります。' },
    { id:'blow', parent:'angel', x:647, y:473, icon:11, ...hybrid,
      name:'ホーリーブロウ', finalName:'聖なる裁撃', power:blow.map(v => v * 2), magicPower:blow,
      mp:[13,14,15,16,17], cooldown:8,
      finalEffect:'命中補正+10。物理と魔法の両方で光属性ダメージを与え、一定の確率で敵を麻痺させます。' },
    stat('attack','blow',778,413,'攻撃力',40),
    { id:'smite', parent:'attack', x:778, y:560, icon:12, ...hybrid,
      name:'ホーリースマイト', finalName:'正義の暴打', finalType:'物理攻撃',
      power:smite.map((v,i) => v + smiteMagic[i]), magicPower:smiteMagic, mp:[21,25,28,31,30], cooldown:10,
      finalEffect:'命中補正+20。敵1体に光属性の物理ダメージを与えます。' },
    { id:'illusion', parent:'angel', x:347, y:473, icon:13, type:'弱体化',
      name:'まやかしの光', finalName:'堕落の光', mp:[21,24,26,28,28], cooldown:10,
      effect:i => '1分間、範囲内の最大30体の敵のリンクを切り、知力を' + intDown[i] + 'と' + intDown[i] + '%' +
        (i >= 2 ? '、器用を' + (i === 2 ? '10と10%' : '20と20%') : '') + '下げます。',
      finalEffect:'15秒間、範囲内の最大30体の敵のリンクを切り、知力・器用・速さを各23%下げます。' },
    stat('intellect','illusion',214,557,'知力',40),
    { id:'silence', parent:'intellect', x:347, y:652, icon:14, type:'沈黙',
      name:'サイレンス', finalName:'封心鎮圧', mp:19, cast:2, cooldown:[30,24,19,15,30],
      effect:i => '敵を30秒間沈黙させ、スキルを封じます。' + (i === 4 ? '沈黙の判定を3回行います。' : '') },
    { id:'peace', parent:'silence', x:497, y:726, icon:15, type:'毒',
      name:'平和な心', finalName:'悔根の心', mp:[11,11,11,11,22], cooldown:[18,14,14,11,20],
      effect:i => '敵のヘイトを' + (i >= 2 ? '大きく' : '') + '下げ、攻撃速度' + (i >= 2 ? 'と攻撃力' : '') + 'を下げる毒を付与します。',
      finalEffect:'敵のヘイトをさらに大きく下げます。攻撃速度と攻撃力を下げる毒に加え、一定の確率で沈黙も与えます。' },
    stat('inheritHp','peace',666,707,'最大HP',300,true)
  ]
  return {
    id:'cleric', name:'クレリック', english:'CLERIC',
    // 旧版では継承HPがホーリースマイトの先にあった。元の保存スロットは変更しない。
    migrateSave(build) {
      const old = build?.levels
      if (!old) return build
      const movedHp = old.inheritHp && old.smite && !old.peace
      if (!movedHp && !Object.hasOwn(old,'crusade')) return build
      const { crusade, ...levels } = old
      if (movedHp) {
        for (const id of ['illusion','intellect','silence','peace']) levels[id] ??= 1
      }
      return { ...build, levels }
    },
    portrait:'assets/cleric-sketch.png', atlas:'assets/cleric-ink.svg',
    root:{id:'root',x:497,y:382,name:'クレリック',icon:0,atlas:'assets/cleric-stats.svg'},
    stats:['最大HP','防御力','精神','最大MP','知力','攻撃力','物理耐性','毒耐性'],
    minWidth:898, minHeight:710, minNarrowWidth:408, narrowRatio:1.62,
    leftControls:['defense','selfHeal','spirit','heal','liberty','blow','attack'],
    narrowLeftControls:['selfHeal','heal','spirit','cure','mp','inheritSpirit','liberty','groupHeal','attack','smite','inheritHp','silence','blow'],
    narrow:{
      root:[500,397],oath:[340,286],defense:[340,186],mercy:[340,82],hp:[109,39],
      bubble:[109,143],inheritMp:[109,261],charity:[248,374],
      selfHeal:[660,286],spirit:[660,196],heal:[660,104],cure:[862,44],mp:[888,151],
      inheritSpirit:[888,261],liberty:[752,374],groupHeal:[874,474],
      angel:[500,590],blow:[666,500],attack:[885,559],smite:[874,653],inheritHp:[690,731],
      illusion:[334,500],intellect:[115,568],silence:[260,652],peace:[387,730]
    },
    nodes:nodes.map(n => ({max:5,cast:0,cooldown:0,...n}))
  }
})()
if (typeof module !== 'undefined') module.exports = cleric
