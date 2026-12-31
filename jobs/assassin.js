// GameWith NFT p6697、共有の威力修正表「日本語」43〜61行（12/13の物理・魔法威力欄）。
// 前提と分岐はSULEBOXのアサシン構成図。黒龍双咬斬・死神の爪・[継承]知力は対象外。
const assassin = (() => {
  const icons = {
    攻撃力:['assets/skills-ink.svg',12], 知力:['assets/wizard-stats.svg',1],
    器用:['assets/monk-ink.svg',12]
  }
  function stat(id, parent, x, y, key, inherited = false) {
    const amount = inherited && key === '器用' ? 150 : 40
    const [atlas, icon] = inherited ? ['assets/skills-ink.svg',14] : icons[key]
    return {id,parent,x,y,icon,atlas,stat:key,amount,inherited,max:1,type:'パッシブ',
      name:(inherited ? '[継承]' : '') + key + '+' + amount,
      effect:key + 'が' + amount + '上がります。' + (inherited ? '転職後も効果が続きます。' : 'アサシンの間は常に有効です。')}
  }
  const flash = [200,252,264,346,204], wave = [250,315,330,432,480], waveHits = [3,3,3,3,2]
  // エレナイ潜在禁書庫の参考値。12/13の威力修正は本体のみに適用する。
  const dragonAmbush = [{perHit:200,hits:1}]
  const shadowAmbush = [{perHit:150,hits:2}]
  const poison = {perHit:50,hits:6,seconds:10}, strongPoison = {perHit:100,hits:4,seconds:3}
  // 実機の強化画面で全5段階を確認。魔導眼では攻撃力補正がなくなり、魔法威力が上がる。
  const durations = ['3分20秒','3分20秒','5分','5分','5分']
  const focusRate = [5,7,10,13,15]
  const focusStat = i => i === 4 ? '魔法威力' : '攻撃力'
  const focusBonus = i => ({[focusStat(i)]:focusRate[i]})
  const venom = [13,26,41,60], ticks = [7,7,8,8], tickSeconds = [3,2,2,1]
  const dex = [100,160,240,250,0], dexRate = [0,0,0,10,20]
  // エレナイ潜在禁書庫「アサシン」の参考値。クリ値の上昇率は発生確率と区別する。
  const eyeSeconds = [35,42,42,50,50]
  const eyeRates = [
    {物理クリ値:450,魔法クリ値:250},
    {物理クリ値:450,魔法クリ値:250},
    {物理クリ値:450,魔法クリ値:450},
    {物理クリ値:450,魔法クリ値:450},
    {物理クリ値:300,魔法クリ値:300,クリ倍率:50}
  ]
  const summaryStats = ['速さ','魔法威力','物理クリ値','魔法クリ値','クリ倍率']
  // SULEBOXの速さ1,000あたりクリティカル倍率+0.5の目安をDPS2のO44と同じ式で換算。
  const critBonus = speed => speed / 2000
  const criticalDps = multiplier => multiplier / 2 * 0.5
  const eyeDps = i => criticalDps((eyeRates[i]?.クリ倍率 || 0) / 100)
  function dpsModifiers(levels, speed) {
    const bonus = levels.focus ? focusBonus(levels.focus - 1) : {}
    const mastery = levels.mastery === 5 ? criticalDps(critBonus(speed)) : 0
    const eye = levels.eye ? eyeDps(levels.eye - 1) : 0
    // 両方の強化が有効な間の試算。同じ倍率への加算分を足し、物理・魔法に1回だけ掛ける。
    return {physical:bonus.攻撃力 || 0, magic:bonus.魔法威力 || 0, critical:mastery + eye, mastery, eye}
  }

  const nodes = [
    // 上の黒龍と影斬り。隠密追撃は闇属性の物理攻撃。
    stat('attackTop','root',500,250,'攻撃力'),
    { id:'flash',parent:'attackTop',x:500,y:140,icon:0,
      name:'黒龍閃',finalName:'黒龍牙撃',type:'魔法攻撃',finalType:'物理攻撃',
      power:flash.map(p=>p*2),hits:2,magicPower:flash.map((p,i)=>i===4?0:p*2),ambush:dragonAmbush,
      cooldown:[15,15,12,12,9],mp:[27,31,31,36,26],
      effect:i => '威力' + flash[i] + 'の闇属性' + (i === 4 ? '物理' : '魔法') + '攻撃を2回放ちます。' },
    stat('mindTop','flash',500,42,'知力'),
    { id:'wave',parent:'mindTop',x:311,y:153,icon:1,
      name:'黒龍滅波',finalName:'黒龍影伏波',type:'魔法攻撃',
      power:wave.map((p,i)=>p*waveHits[i]),hits:waveHits,magicPower:wave.map((p,i)=>p*waveHits[i]),ambush:dragonAmbush,
      cooldown:[20,20,16,16,16],mp:[55,62,62,70,58],
      effect:i => '威力' + wave[i] + 'の闇属性魔法攻撃を' + waveHits[i] + '回放ちます。' +
        (i === 4 ? '隠密中に使うと、攻撃後に再び隠密状態になります。' : '') },
    stat('inheritAttack','mindTop',689,150,'攻撃力',true),
    { id:'shadow',parent:'inheritAttack',x:815,y:255,icon:2,
      name:'影斬り',finalName:'大影切断',type:'物理攻撃',power:[120,189,198,216,240],
      ambush:shadowAmbush,finalAmbush:[{perHit:250,hits:2},...shadowAmbush],
      poison:[poison,poison,poison,strongPoison,strongPoison],
      cooldown:[25,25,20,16,20],mp:[30,32,35,37,39],
      effect:i => '闇属性の一撃で、一定確率で' + (i < 3 ? '毒' : '麻痺を誘発しやすい強い毒') +
        'を与えます。毒ダメージが入るたびに麻痺判定があります。' },

    // 左下から左上に向かう妨害・毒
    { id:'sleep',parent:'root',x:334,y:474,icon:3,
      name:'催眠波',finalName:'催眠連波',type:'睡眠',mp:13,cast:[2.5,2,1.5,1,0.5],cooldown:[20,16,13,10,1],
      effect:i => '敵を' + (i === 4 ? 5 : 25) + '秒間眠らせます。ダメージを受けると目を覚まします。' },
    stat('dexInner','sleep',278,589,'器用'),
    { id:'venom',parent:'dexInner',x:278,y:705,icon:4,
      name:'毒手',finalName:'猛毒手',type:'毒',mp:[5,7,9,11,22],cooldown:[10,10,10,10,20],
      delayed:[...venom.map((p,i)=>p*ticks[i]),0], delayedHits:ticks,
      effect:i => '毒針で敵を突き、' + tickSeconds[i] + '秒ごとに威力' + venom[i] + 'の土属性魔法ダメージを' + ticks[i] + '回与えます。',
      finalEffect:'毒針で敵を突き、現在HPの10%に相当するダメージを即座に与えます。',
      dpsNote:'継続・割合ダメージはDPS対象外' },
    stat('dexOuter','venom',91,590,'器用'),
    { id:'helm',parent:'dexOuter',x:91,y:470,icon:5,
      name:'兜割り',finalName:'闇の恐慌',type:'弱体化',cast:2,cooldown:10,mp:9,
      effect:i => (i < 2 ? 20 : 30) + '秒間、敵の防御力を' + (i ? '300と20%' : '200と10%') +
        '、精神を' + (i ? 50 : 33) + '%' + (i === 3 ? '、知力を200' : '') + '下げます。',
      finalEffect:'30秒間、敵の闇耐性を100、精神を50%、知力を200下げます。' },
    { id:'dart',parent:'helm',x:91,y:342,icon:6,
      name:'吹き矢',finalName:'猛毒の吹き矢',type:'魔法攻撃',magical:true,power:[50,53,110,120,240],
      cooldown:[40,32,32,25,25],mp:[7,7,7,7,11],
      effect:'物理属性の魔法攻撃を放ち、一定確率で敵を15秒間麻痺させます。',
      finalEffect:'物理属性の魔法攻撃を放ち、一定確率で敵の現在HPの10%を即座に削る毒を与えます。' },

    // 中央下の継承
    stat('mindBottom','root',500,487,'知力'),
    stat('inheritDex','mindBottom',500,607,'器用',true),

    // 右下から右上に向かう強化・隠密
    { id:'focus',parent:'root',x:666,y:474,icon:7,
      name:'精神集中',finalName:'魔導眼',type:'強化魔法',mp:[9,11,11,14,16],cast:2,cooldown:10,strength:[1,1,2,2,2],
      modifiesDps:true,
      effect:i => durations[i] + 'の間、自分の' + focusStat(i) + 'が' + focusRate[i] + '%上がります。',
      statBonus:i => ({duration:durations[i],percent:focusBonus(i)}) },
    stat('attackRight','focus',722,589,'攻撃力'),
    { id:'mastery',parent:'attackRight',x:722,y:705,icon:8,
      name:'必殺の極意',finalName:'皆殺しの誓い',type:'強化魔法',mp:[9,11,14,17,22],cast:2,cooldown:10,strength:[1,1,1,1,2],
      modifiesDps:true,
      effect:i => '10分間、対象の器用が' + dex[i] + (i === 3 ? 'と10%' : '') + '上がります。',
      finalEffect:'10分間、対象の器用が20%上がり、速さに応じてクリティカル最大倍率も上がります。',
      statBonus:(i,lowHp,speed) => ({duration:'10分',flat:dex[i] ? {器用:dex[i]} : {},percent:{器用:dexRate[i]},
        note:i === 4 ? (speed ? 'クリティカル最大倍率 +' + critBonus(speed) + '（速さ' + speed + 'で試算）' : 'クリティカル最大倍率が上昇。DPS内訳で速さを設定できます。') : ''}) },
    { id:'cloak',parent:'mastery',x:909,y:589,icon:9,
      name:'闇の衣',finalName:'闇の帳',type:'隠密',strength:1,cooldown:[30,30,24,24,24],mp:[16,16,16,16,8],
      effect:i => (i === 0 ? 12 : 18) + '秒間、' + (i === 4 ? '自分か仲間' : '自分') + 'の姿を隠して敵の狙いをそらします。' +
        (i < 3 ? '移動以外の行動で解除されます。' : '被ダメージ、移動、アイテム使用では解除されません。その他の行動で解除されます。') },
    stat('inheritSpeed','cloak',909,472,'速さ',true),
    { id:'eye',parent:'inheritSpeed',x:909,y:351,icon:10,
      name:'死神の眼',finalName:'死神の殺意',type:'強化魔法',strength:2,cooldown:60,mp:[39,43,48,52,55],
      effect:i => {
        const {物理クリ値,魔法クリ値,クリ倍率} = eyeRates[i]
        const values = 物理クリ値 === 魔法クリ値 ? `物理・魔法のクリ値が各${物理クリ値}%` :
          `物理クリ値が${物理クリ値}%、魔法クリ値が${魔法クリ値}%`
        const multiplier = クリ倍率 ? `、クリ倍率が${クリ倍率}%` : ''
        return `${eyeSeconds[i]}秒間、${values}${multiplier}上がります。（エレナイ参考値）`
      },
      statBonus:i => ({duration:eyeSeconds[i]+'秒',percent:eyeRates[i],note:'エレナイ参考値'}),
      modifiesDps:true,
      dpsNote:i => eyeDps(i) ? `効果中のDPS補正 ＋${eyeDps(i)*100}%` : 'クリ値はDPS計算の対象外です' }
  ]
  return {
    id:'assassin',name:'アサシン',english:'ASSASSIN',speedCondition:true,dpsModifiers,
    portrait:'assets/assassin-sketch.png',atlas:'assets/assassin-ink.svg',
    root:{id:'root',name:'アサシン',x:500,y:365,icon:15},
    stats:['攻撃力','知力','器用',...summaryStats],summaryStats,
    minWidth:860,minHeight:713,minNarrowWidth:430,narrowRatio:1.6,
    leftControls:['sleep','dexInner','venom','wave','shadow','cloak','inheritSpeed','eye'],
    narrowLeftControls:['wave','sleep','inheritAttack','shadow','cloak','inheritSpeed','eye','mastery','attackRight'],
    narrow:{
      root:[500,350],attackTop:[500,238],flash:[500,135],mindTop:[500,42],
      wave:[252,140],inheritAttack:[754,140],shadow:[808,243],
      sleep:[310,425],dexInner:[328,551],venom:[310,699],dexOuter:[105,600],helm:[104,496],dart:[104,361],
      mindBottom:[500,493],inheritDex:[500,614],
      focus:[690,425],attackRight:[672,551],mastery:[690,699],cloak:[895,600],inheritSpeed:[896,496],eye:[896,361]
    },
    nodes:nodes.map(n=>({max:5,cast:0,...n}))
  }
})()
if (typeof module !== 'undefined') module.exports = assassin
