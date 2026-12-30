// ファイターの数値は GameWith NFT p5679 に基づく。威力は1対象・1回発動あたり。
// 座標はゲーム画面の枝を保ったまま、名前と上下ボタンのスペースを確保。
const fighter = (() => {
  const attack = { type: '物理攻撃', cast: 0 }
  const buff = { type: '強化魔法', cast: 2 }
  const passiveType = { finalType: 'パッシブ' }
  const stat = (id, parent, x, y, key, inherited = false) => {
    const amount = { 攻撃力:40, 防御力:80, 防御効率:8 }[key]
    return { id, parent, x, y, stat:key, inherited, amount, max:1, type:'パッシブ',
      name: (inherited ? '[継承]' : '') + key + '+' + amount,
      icon: inherited ? 14 : key === '攻撃力' ? 13 : 14,
      atlas: inherited ? 'assets/skills-ink.svg' : undefined,
      effect: key + 'が' + amount + '上昇します。' + (inherited ? '転職後も効果が続きます。' : 'ファイターの間は常に有効です。') }
  }
  const four = v => ({ 腕力:v, 体力:v, 器用:v, 速さ:v })
  const two = v => ({ 腕力:v, 体力:v })
  const creed = [20,40,60,60]
  const valor = [50,80,120,160]
  const muscle = [200,230,230,270,250]
  const defense = [400,800,1200,1600], defensePct = [5,8,11,15]
  const shield = [20,20,30,30,25], guard = [50,60,70,80,50]
  const retaliate = [0,3,6,10]
  const tenMinutes = '10分'
  const nodes = [
    { id:'slash', parent:'root', x:625, y:340, icon:0, ...attack,
      name:'スラッシュ', finalName:'滅多斬り', power:[100,140,160,200,270], hits:[2,2,2,2,3],
      cooldown:[4,4,4,4,5], mp:[5,7,9,11,0],
      effect:i => '素早い物理属性の2連斬り。' + (i >= 2 ? '命中補正は初撃が+20、次の一撃が+10です。' : ''),
      finalEffect:'風属性の3連斬り。命中補正は順に+30、+20、+10。反動で現在HPの3%を使います。' },
    { id:'creed', parent:'root', x:356, y:349, icon:1, ...buff, ...passiveType,
      name:'戦士の心得', finalName:'戦士の誇り', cooldown:0, mp:[7,9,13,17,0], strength:[1,1,2,2,0],
      effect:i => '10分間、自分の腕力・体力・器用・速さがそれぞれ+' + creed[i] + (i === 3 ? '、さらに各+5%' : '') + '。',
      finalEffect:'腕力・体力・器用・速さが常に10%上がります。HPが50%未満（火事場）なら攻撃力も10%上がります。',
      statBonus:(i,low) => i === 4 ? {percent:{ ...four(10), ...(low ? {攻撃力:10} : {}) }} :
        {duration:tenMinutes, flat:four(creed[i]), percent:i === 3 ? four(5) : {}},
      dpsBonus:.10, dpsRequiresLowHp:true },

    // スラッシュから上へ
    { id:'taunt', parent:'slash', x:753, y:261, icon:2, name:'挑発', finalName:'不屈の挑発',
      type:'挑発', cast:0, cooldown:[8,10,12,9,8], mp:[0,6,11,11,17],
      effect:i => '挑発値' + [5,12,20,20][i] + 'で敵を引きつけます。攻撃力が高いほど効果が増し、自動攻撃中はバーストゲージも少し増えます。',
      finalEffect:'遠方にも届く挑発値20の挑発。攻撃力に応じて効果が増し、自動攻撃中はバーストゲージが増えます。HP50%未満（火事場）で使うと30秒間、攻撃力+200、防御力+800。',
      statBonus:(i,low) => i === 4 && low ? {duration:'30秒',flat:{攻撃力:200,防御力:800}} : null },
    stat('inheritAttack', 'taunt', 596, 159, '攻撃力', true),
    { id:'ki', parent:'taunt', x:765, y:110, icon:3, ...attack,
      name:'練気斬', finalName:'魂震練気斬', finalType:'物理・魔法攻撃',
      power:[200,230,250,300,600], magicPower:[0,0,0,0,300], hits:[1,1,1,1,2], cooldown:[10,10,9,9,12], mp:[17,20,22,26,0],
      effect:i => '魔属性の斬撃に挑発値' + [5,5,10,12][i] + 'が付きます。自動攻撃中はバーストゲージも少し増えます。',
      finalEffect:'物理・魔法各300の魔属性攻撃。命中補正+20、挑発値15。自動攻撃中はバーストゲージも少し増えます。反動で現在HPの5%を使います。' },
    stat('attackTop', 'ki', 639, 54, '攻撃力'),
    // スラッシュから右へ
    stat('attackMiddle', 'slash', 645, 550, '攻撃力'),
    { id:'strike', parent:'attackMiddle', x:756, y:464, icon:4, ...attack, name:'破気撃', finalName:'血獄撃',
      power:[130,160,160,190,200], lowHpExtra:[{perHit:400,hits:1}], cooldown:[7,7,5.5,5.5,7], mp:[9,11,11,13,15],
      effect:'気を集中して魔属性の一撃を放ちます。',
      finalEffect:'威力200の魔属性攻撃。HPが50%未満（火事場）なら威力400の追撃が発生し、合計威力が600になります。' },
    stat('attackRight', 'strike', 903, 355, '攻撃力'),
    { id:'cleave', parent:'attackRight', x:905, y:220, icon:5, ...attack, name:'なぎ払い', finalName:'渾身薙ぎ',
      power:[150,190,230,270,290], cooldown:[8,8,8,8,9], mp:[10,12,14,16,20],
      effect:'大きく武器を振り、敵1体に物理属性のダメージを与えます。',
      finalEffect:'狙った敵とその周囲をまとめて攻撃。最大3体にそれぞれ威力290の物理属性ダメージを与えます。' },

    // 戦士の心得から上へ
    { id:'counter', parent:'creed', x:393, y:192, icon:6, ...buff, name:'カウンターアタック', finalName:'マルチカウンター',
      cast:3, cooldown:30, strength:1, mp:[11,11,11,17,11],
      effect:i => '10分間、物理攻撃を受けると一定確率で反撃します。器用の影響は' + ['標準','やや大きめ','大きめ','大きめ'][i] + 'です。' + (i === 3 ? '効果中は攻撃力も5%上がります。' : ''),
      finalEffect:'10分間、物理攻撃に対して確率で反撃します。器用の影響が大きく、ほかのカウンタースキルと併用できます。',
      statBonus:i => i === 3 ? {duration:tenMinutes,percent:{攻撃力:5}} : null,
      dpsBonus:.05, dpsLevel:4 },
    { id:'critical', parent:'counter', x:371, y:57, icon:7, ...buff, name:'クリティカルカウンター', finalName:'熾烈なる報復',
      cast:3, cooldown:30, strength:1, mp:[18,20,22,25,25],
      effect:i => '10分間、反撃が必ずクリティカルになります。' + (i ? '防御力も' + retaliate[i] + '%上がります。' : ''),
      finalEffect:'10分間、反撃が必ずクリティカルになります。物理クリティカル倍率が1上がり、クリティカル耐性は半分になります。',
      statBonus:i => i === 4 ? {duration:tenMinutes,flat:{物理クリ倍率:1},percent:{クリ耐性:-50}} :
        i ? {duration:tenMinutes,percent:{防御力:retaliate[i]}} : null,
      dpsBonus:1 / 2 * .5 },
    // 戦士の心得から左へ
    { id:'valor', parent:'creed', x:220, y:301, icon:8, ...buff, name:'戦う勇気', finalName:'みなぎる闘志',
      cooldown:0, strength:1, mp:[8,11,15,19,19],
      effect:i => '10分間、味方1人の腕力と体力を各' + valor[i] + '上げます。',
      finalEffect:'10分間、味方1人の腕力・体力・器用・速さを各100上げます。',
      statBonus:i => ({duration:tenMinutes,flat:i === 4 ? four(100) : two(valor[i])}) },
    stat('defenseTop', 'valor', 86, 218, '防御力'),
    stat('inheritDefense', 'defenseTop', 86, 356, '防御力', true),
    { id:'physique', parent:'defenseTop', x:198, y:171, icon:9, ...buff, name:'筋骨隆々', finalName:'超人化',
      cooldown:180, strength:2, mp:[28,32,32,37,39],
      effect:i => '呼吸を整え、' + (i < 2 ? '90秒間' : '3分間') + '自分の腕力と体力を各' + muscle[i] + '上げます。',
      finalEffect:'3分間、自分の腕力と体力が各250上がり、12秒ごとにHPが回復します。回復量は精神に応じて変わります。',
      statBonus:i => ({duration:i < 2 ? '90秒' : '3分',flat:two(muscle[i])}) },
    // 戦士の心得から下へ
    { id:'stance', parent:'creed', x:359, y:513, icon:10, ...buff, ...passiveType,
      name:'防御のかまえ', finalName:'熟練の守備', cooldown:[60,60,60,60,0], mp:[22,26,29,29,0], strength:[1,1,2,2,0],
      effect:i => '45秒間、自分の防御力が+' + defense[i] + '、さらに+' + defensePct[i] + '%。',
      finalEffect:'常時、自分の防御力が20%上がります。',
      statBonus:i => i === 4 ? {percent:{防御力:20}} : {duration:'45秒',flat:{防御力:defense[i]},percent:{防御力:defensePct[i]}} },
    stat('defenseMiddle', 'stance', 226, 441, '防御力'),
    { id:'shield', parent:'stance', x:228, y:604, icon:11, ...buff, name:'シールドガード', finalName:'アダマントガード',
      cast:0, cooldown:30, mp:[5,6,7,8,9], strength:[1,1,2,2,2],
      effect:i => [15,20,20,25][i] + '秒間、自分のガード値を' + shield[i] + '上げます。',
      finalEffect:'20秒間、自分のガード値が25上がります。HPが50%未満（火事場）ならガード効果も30上がります。',
      statBonus:(i,low) => ({duration:[15,20,20,25,20][i] + '秒',flat:{ガード値:shield[i],...(low && i === 4 ? {ガード効果:30} : {})}}) },
    stat('defenseBottom', 'shield', 91, 702, '防御力'),
    stat('inheritEfficiency', 'defenseBottom', 85, 509, '防御効率', true),
    { id:'guard', parent:'defenseBottom', x:337, y:712, icon:12, ...buff, ...passiveType, name:'ガードスタンス', finalName:'盾の達人',
      cast:0, cooldown:[60,60,60,60,0], mp:[9,11,14,16,0], strength:[1,1,2,2,0],
      effect:i => [30,40,50,60][i] + '秒間、盾のガード値が' + guard[i] + '%上がります。',
      finalEffect:'盾のガード値が常に50%上がります。',
      statBonus:i => ({duration:i === 4 ? '常時' : [30,40,50,60][i] + '秒',percent:{ガード値:guard[i]}}) }
  ]
  return {
    id:'fighter', name:'ファイター', english:'FIGHTER', hpCondition:true,
    portrait:'assets/fighter-sketch.png', atlas:'assets/fighter-ink.svg',
    root:{ id:'root', x:494, y:429, name:'ファイター', icon:15 },
    stats:['攻撃力','防御力','ガード値','腕力','体力','器用','速さ','防御効率','ガード効果','物理クリ倍率','クリ耐性'],
    minWidth:780, minHeight:630, minNarrowWidth:392, narrowRatio:1.55,
    leftControls:['attackTop','slash','attackRight','attackMiddle','stance','defenseBottom'],
    narrowLeftControls:['attackTop','cleave','taunt','attackRight','slash','stance','defenseMiddle'],
    narrow:{
      critical:[305,52], counter:[321,185], physique:[114,171], defenseTop:[90,279],
      valor:[312,294], inheritDefense:[117,394], creed:[338,402],
      stance:[356,580], defenseMiddle:[226,489], shield:[320,672],
      defenseBottom:[85,734], inheritEfficiency:[109,591], guard:[558,734],
      root:[520,487], slash:[632,350], taunt:[741,248], inheritAttack:[562,164],
      ki:[756,81], attackTop:[594,44], cleave:[896,184], attackRight:[900,365],
      strike:[789,500], attackMiddle:[655,610]
    },
    nodes: nodes.map(n => ({max:5, ...n}))
  }
})()
if (typeof module !== 'undefined') module.exports = fighter
