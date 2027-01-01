// Re:birthの各スキル画面と、12月13日修正表「日本語」161〜188行。
// 魔法欄は1ヒットの威力。連撃の追加はLv.5かつHP50%未満のみ。
const dragSaber = (({tree,stat,mixed}) => {
  const attack = [20,25,25,30,0], duration = [20,20,30,30,30], dex = [200,250,250,300]
  function dpsModifiers(levels) {
    const lv = levels.blood
    return {physical:lv ? attack[lv-1] : 0,magic:lv === 5 ? 20 : 0,critical:0}
  }
  function blade(element, physical, magic, count) {
    return {...mixed(physical,magic,count),
      effect:`${element}属性の物理攻撃に続き、同じ属性の魔法で${count}回攻撃します。`}
  }
  function dance(hits, perHit) {
    return {type:'物理攻撃',hits,power:perHit.map(p=>p*hits),lowHpBonusHits:hits,
      effect:i => `1発の威力が${perHit[i]}の物理属性攻撃を${hits}回繰り出します。` +
        (i === 4 ? `HP50%未満（火事場）ならさらに${hits}撃。追撃は本体と同じ1撃${perHit[i]}で試算します。` : '')}
  }
  const nodes = [
    stat('dex','root',363,361,'器用'),
    {id:'thunderCut',parent:'dex',x:444,y:234,icon:0,name:'サンダーカット',finalName:'突攻・サンダーカット',
      ...blade('風',[160,231,252,273,338],[131,144,181,196,196],4),cooldown:[24,24,24,19,16],mp:[32,35,39,39,0],hpCostPercent:[0,0,0,0,3]},
    stat('mp','thunderCut',316,166,'最大MP'),
    {id:'thunderSaber',parent:'mp',x:443,y:45,icon:1,name:'サンダーセイバー',finalName:'突攻・サンダーセイバー',
      ...blade('風',[200,286,312,338,429],[175,193,241,261,300],5),cooldown:[30,30,30,24,20],mp:[55,59,69,69,0],hpCostPercent:[0,0,0,0,4]},
    {id:'flameCut',parent:'dex',x:252,y:323,icon:2,name:'フレイムカット',finalName:'突攻・フレイムカット',
      ...blade('火',[150,220,240,260,325],[113,124,156,169,169],4),cooldown:[23,23,23,18,16],mp:[30,32,37,37,0],hpCostPercent:[0,0,0,0,3]},
    stat('mpLeft','flameCut',164,165,'最大MP'),
    {id:'flameSaber',parent:'mpLeft',x:105,y:269,icon:3,name:'フレイムセイバー',finalName:'突攻・フレイムセイバー',
      ...blade('火',[200,286,312,338,429],[160,176,221,239,276],5),cooldown:[30,30,30,24,20],mp:[53,57,66,66,0],hpCostPercent:[0,0,0,0,4]},

    stat('speed','root',640,320,'速さ'),
    {id:'dance',parent:'speed',x:743,y:235,icon:4,name:'剣の舞',finalName:'活死剣舞',
      ...dance(2,[100,110,144,156,169]),mp:0,hpCostPercent:[1,2,2,2,3],cooldown:[18,15,12,9,10]},
    {id:'flash',parent:'dance',x:905,y:226,icon:5,name:'フラッシュサミング',finalName:'一瞬之隙',
      type:'弱体化',mp:33,cast:[2,2,2,1,1],cooldown:[40,32,32,32,26],
      effect:i => `敵の注意を引きつけ、30秒間、防御力を${i ? 40 : 20}%下げます。` +
        (i >= 2 ? 'ガード値も半減します。' : '') + (i === 3 ? 'さらに器用が30%下がります。' : ''),
      finalEffect:'敵の注意を引きつけ、5秒間、防御力をほぼゼロにします。'},
    {id:'strike',parent:'flash',x:737,y:105,icon:6,name:'ストライクスリー',finalName:'死地参刃舞',
      ...dance(3,[100,110,138,150,159]),mp:0,hpCostPercent:[1,1,2,2,3],cooldown:[18,15,15,12,12]},
    {id:'frenzy',parent:'strike',x:598,y:54,icon:7,name:'狂剣の舞',finalName:'無我・狂剣舞踏',
      ...dance(4,[100,110,132,143,150]),mp:0,hpCostPercent:[2,2,2,2,4],cooldown:[21,19,14,12,10]},

    stat('hp','root',500,516,'最大HP'),
    stat('inheritHp','hp',360,548,'最大HP',40,true),
    {id:'blood',parent:'inheritHp',x:324,y:674,icon:8,name:'ドラゴンブラッド',finalName:'ドラゴンスピリット',
      type:'強化魔法',modifiesDps:true,cooldown:60,mp:[44,49,49,53,62],strength:1,
      effect:i => `${duration[i]}秒間、自分の攻撃力が${attack[i]}%上がります。5秒ごとに20ダメージを受けます。`,
      finalEffect:'30秒間、自分の魔法威力が20%上がります。5秒ごとに物理属性の20ダメージを計6回受け、そのたびに最大MPの1%を回復します。',
      statBonus:i => ({duration:duration[i]+'秒',percent:i === 4 ? {魔法威力:20} : {攻撃力:attack[i]}})},
    stat('inheritDex','blood',166,606,'器用',150,true),
    {id:'oath',parent:'hp',x:500,y:717,icon:9,name:'血の誓い',finalName:'命を闘志に',
      type:'強化魔法',finalType:'変換',mp:[16,20,25,29,0],cooldown:30,strength:[1,1,1,1,0],
      effect:i => (i ? '戦闘中のみ。' : '') + `4分間、器用が${dex[i]}上がり、${i < 2 ? '8秒ごとに4' : '6秒ごとに3'}ダメージを受けます。自動攻撃中はそのたびにバーストゲージが少し増えます。`,
      finalEffect:'現在のHPの半分を消費します。自動攻撃中ならバーストゲージが1本増えます。',
      statBonus:i => i < 4 ? {duration:'4分',flat:{器用:dex[i]}} : null},
    stat('inheritMp','hp',640,548,'最大MP',40,true),
    {id:'impact',parent:'inheritMp',x:686,y:665,icon:10,name:'ブラッドインパクト',finalName:'ブラッドフレンジー',
      type:'挑発',threat:[-5,-10,-15,-20,0],mp:0,cooldown:30,
      effect:i => `敵の戦意を削り、自分は${5-i}ダメージを${[4,5,7,11][i]}回受けます。自動攻撃中はそのたびにバーストゲージが少し増えます。`,
      finalEffect:'自分の最大HPの20%分のダメージを受けます。受けたダメージに応じてMPを回復し、敵の戦意を削ります。'},
    stat('hpRight','impact',846,580,'最大HP')
  ]
  return tree({
    id:'dragSaber',name:'ドラグセイバー',english:'DRAG SABER',center:[500,382],
    portrait:'assets/dragSaber-sketch.png',atlas:'assets/dragSaber-ink.svg',
    hpCondition:true,dpsModifiers,stats:['攻撃力','器用','最大HP','最大MP','速さ','魔法威力'],
    summaryStats:['最大MP','速さ','魔法威力'],
    leftControls:['flash','flameSaber','dance','blood','inheritHp','hpRight'],
    narrowLeftControls:['flash','strike','dance','speed','blood','oath','inheritHp','hpRight'],
    narrow:{
      root:[486,414],dex:[346,337],thunderCut:[392,235],mp:[410,145],thunderSaber:[417,55],
      flameCut:[126,337],mpLeft:[119,247],flameSaber:[151,153],
      speed:[730,383],dance:[844,303],flash:[843,213],strike:[807,126],frenzy:[741,39],
      hp:[496,519],inheritHp:[293,574],blood:[270,669],inheritDex:[119,504],
      oath:[494,741],inheritMp:[713,575],impact:[696,665],hpRight:[892,506]
    }
  }, nodes)
})(typeof module !== 'undefined' ? require('./dragons.js') : dragonSkills)
if (typeof module !== 'undefined') module.exports = dragSaber
