// GameWith NFT p6778。攻撃4種は共有の威力修正表「日本語」F190:F205とJ列を優先。
// 「骨までしゃぶって」の継承HPはパイルバンカー左側。ワヨンの覚醒術・東方・西方は対象外。
const guardian = (() => {
  function stat(id, parent, x, y, key, amount, inherited = false) {
    const [atlas,icon] = inherited ? ['assets/skills-ink.svg',14] :
      key === '最大HP' ? ['assets/cleric-stats.svg',1] : ['assets/fighter-ink.svg',14]
    return { id, parent, x, y, atlas, icon, max:1, stat:key, amount, inherited, type:'パッシブ',
      name:(inherited ? '[継承]' : '') + key.replace('最大','') + '+' + amount,
      effect:key + 'が' + amount + '上がります。' + (inherited ? '転職後も効果が続きます。' : 'ガーディアンの間は常に有効です。') }
  }

  const buff = {type:'強化魔法', cast:2, strength:1, cooldown:10}
  const attack = {type:'物理攻撃'}
  const roarGuard = [10,13,13,15], counterPower = [250,265,280,300,250]
  const wall = [200,400,600,800], fortress = [1000,1500,2000,2500,3000]
  const armor = [10,20,20,30], focusTime = [45,40,35,30,20]
  const focusFlat = [100,200,350,500], focusRate = [20,25,30,35,50]
  const shieldTime = [9,9,9,12], dexLoss = [70,40,20,20]
  const provoke = '残りHPが多いほど挑発の効果が高まります。'
  const gain = (small = false) => '自動攻撃中はバーストゲージが' + (small ? '少し' : '') + '増えます。'
  const shout = i => '周囲の敵を引きつけ、仲間を狙いにくくします。' + provoke + gain(i === 0)
  const cover = '30秒間、指定した仲間が受けるダメージを引き受けます。'
  const recoil = '与えたダメージの3%を自分も受けます。'
  const paralyze = '物理ダメージを与え、一定確率で15秒間、敵を麻痺させます。'
  const nodes = [
    // 上の挑発から左へ護衛、右へ反撃。
    stat('hpTop','root',500,179,'最大HP',40),
    { id:'roar', parent:'hpTop', x:500, y:52, icon:0, name:'咆哮', finalName:'鋼の咆哮',
      type:'挑発', strength:1, threat:[22,58,97,114,123], cooldown:[16,16,13,13,13], mp:[11,15,15,18,22],
      effect:i => '敵1体を引きつけ、20秒間、自分の' + (i === 4 ? '防御効率が15' : 'ガード値が' + roarGuard[i]) +
        '上がります。' + provoke + (i ? gain(true) : ''),
      statBonus:i => ({duration:'20秒',flat:i === 4 ? {防御効率:15} : {ガード値:roarGuard[i]}}) },
    { id:'warCry', parent:'roar', x:177, y:145, icon:1, name:'戦の叫び', finalName:'戦慄の叫び',
      type:'挑発', threat:[14,38,63,74,80], cooldown:[14,14,11,11,20], mp:[11,15,18,21,28],
      effect:i => shout(i) + (i === 4 ? '一定確率で麻痺も与えます。' : '') },
    { id:'cover', parent:'warCry', x:177, y:257, icon:2, name:'身代わり', finalName:'不退転の護衛',
      type:'身代わり', strength:2, cooldown:[10,10,10,10,30], mp:0, recovery:[0,0,0,0,2], modifiesDps:true,
      effect:i => cover + (i ? '自分のガード値' + (i > 1 ? 'とガード効果が各5' : 'が5') + '上がります。' : '') +
        (i === 3 ? 'さらに防御力が5%上がります。' : ''),
      finalEffect:cover + '自分のHPが半分未満のとき、HPが変動すると自己ヒールが発動します。回復量は精神に応じて変わり、次の発動まで最低4秒かかります。',
      statBonus:i => i && i < 4 ? {duration:'30秒',flat:i === 1 ? {ガード値:5} : {ガード値:5,ガード効果:5},
        ...i === 3 && {percent:{防御力:5}}} : null },
    { id:'rally', parent:'cover', x:333, y:159, icon:3, name:'猛き雄叫び', finalName:'勝ち鬨の雄叫び',
      type:'挑発', threat:[15,41,68,80,86], cooldown:[22,22,18,18,18], mp:[18,22,22,25,30], modifiesDps:true,
      effect:shout, finalEffect:shout(0) + 'さらに18秒間、パーティ全員の攻撃力と魔法威力が10%ずつ上がります。',
      statBonus:i => i === 4 ? {duration:'18秒',percent:{攻撃力:10,魔法威力:10}} : null },
    { id:'counter', parent:'roar', x:869, y:145, icon:4, name:'ガードカウンター', finalName:'マルチガードカウンター',
      ...buff, cast:3, cooldown:60, mp:[13,18,24,29,36], modifiesDps:true,
      effect:i => '10分間、ガードに成功すると反撃します。' + (i ? '防御力が3%上がります。' : '') +
        (i === 2 ? 'ガード値も5上がります。' : i === 3 ? 'ガード値とガード効果も各5上がります。' : ''),
      finalEffect:'10分間、ガードに成功すると反撃します。他のカウンタースキルと併用できます。',
      statBonus:i => i && i < 4 ? {duration:'10分',percent:{防御力:3},flat:i === 3 ?
        {ガード値:5,ガード効果:5} : i === 2 ? {ガード値:5} : {}} : null },
    { id:'heavy', parent:'counter', x:869, y:267, icon:5, name:'ヘヴィーカウンター', finalName:'コロッサスカウンター',
      ...buff, cast:3, cooldown:60, mp:[22,26,30,34,38], counterPower,
      effect:i => '10分間、反撃のたびに防御力を参照した威力' + counterPower[i] + 'のダメージを上乗せします。' +
        (i === 4 ? '同時に防御力が500上がります。' : ''),
      statBonus:i => i === 4 ? {duration:'10分',flat:{防御力:500}} : null },

    // 左下の鉄壁のかまえから、城壁の陣を経由して上下に分かれる。
    { id:'stance', parent:'root', x:337, y:384, icon:6, name:'鉄壁のかまえ', finalName:'大盾のかまえ',
      ...buff, mp:[9,11,14,16,17], modifiesDps:true,
      effect:i => '3分間、自分の防御力が' + armor[i] + '%上がります。' + (i < 2 ? '回避値は下がります。' : ''),
      finalEffect:'3分間、自分のガード効果が25上がります。',
      statBonus:i => i === 4 ? {duration:'3分',flat:{ガード効果:25}} :
        {duration:'3分',percent:{防御力:armor[i]},note:i < 2 ? '回避値低下' : ''} },
    stat('defense','stance',214,464,'防御力',80),
    { id:'wall', parent:'defense', x:88, y:563, icon:7, name:'城壁の陣', finalName:'大岩の陣',
      ...buff, mp:[14,17,20,24,28],
      effect:i => '3分間、パーティ全員の防御力が' + wall[i] + '上がります。',
      finalEffect:'3分間、パーティ全員の物理属性への耐性が20上がります。',
      statBonus:i => ({duration:'3分',flat:i === 4 ? {物理耐性:20} : {防御力:wall[i]}}) },
    stat('defenseUp','wall',88,457,'防御力',80),
    { id:'focus', parent:'defenseUp', x:88, y:355, icon:8, name:'気合防御', finalName:'屈強なる肉の巨壁',
      ...buff, mp:[25,28,32,36,40], cooldown:[10,20,30,40,60], modifiesDps:true,
      effect:i => focusTime[i] + '秒間、防御に集中し、防御力が' + focusFlat[i] + 'と' + focusRate[i] + '%上がります。回避値は下がります。',
      finalEffect:'20秒間、防御力が50%、防御効率が25上がります。回避値は大きく下がります。',
      statBonus:i => ({duration:focusTime[i] + '秒',flat:i === 4 ? {防御効率:25} : {防御力:focusFlat[i]},
        percent:{防御力:focusRate[i]},note:i === 4 ? '回避値が大きく低下' : '回避値低下'}) },
    stat('defenseDown','wall',185,636,'防御力',80),
    { id:'fortress', parent:'defenseDown', x:269, y:709, icon:9, name:'大城壁の陣', finalName:'不沈城の大陣',
      ...buff, strength:2, mp:[69,75,82,90,100], cooldown:[10,10,10,10,30],
      effect:i => '30秒間、パーティ全員の防御力が' + fortress[i] + '上がります。',
      finalEffect:'15秒間、パーティ全員の防御力が3000、クリティカル耐性が50上がります。',
      statBonus:i => ({duration:i === 4 ? '15秒' : '30秒',flat:{防御力:fortress[i],...i === 4 && {クリ耐性:50}}}) },

    // 真下の攻撃4種。突撃とパイルスラストだけがLv.5で防御力参照に変わる。
    { id:'charge', parent:'root', x:500, y:449, icon:10, name:'突撃', finalName:'ギガントクラッシュ',
      ...attack, power:[100,195,260,480,800], cooldown:[6,6,5,5,6], mp:0, finalDefense:true,
      effect:'敵に体当たりして物理ダメージを与えます。' + recoil,
      finalEffect:'自分の防御力に応じて物理ダメージを与えます。' + recoil },
    { id:'needle', parent:'charge', x:500, y:577, icon:11, name:'ランサーニードル', finalName:'ランサーインパクト',
      ...attack, power:[100,180,280,480,600], cooldown:[5,5,5,5,20], mp:[7,9,11,14,17],
      effect:'命中補正+20。鋭い突きの衝撃波で物理ダメージを与えます。',
      finalEffect:'命中補正+20。突きの衝撃波で物理ダメージを与え、さらに敵の現在HPの1%を削ります。' },
    { id:'bunker', parent:'needle', x:500, y:716, icon:12, name:'パイルバンカー', finalName:'衝点突',
      ...attack, power:[150,300,400,750,750], cooldown:[20,20,16,16,16], mp:16,
      effect:i => paralyze + (i > 1 ? 'Lv.2よりも麻痺しやすくなります。' : ''),
      finalEffect:paralyze + 'Lv.2より麻痺の確率が高く、1撃で2回の麻痺判定があります。' },
    stat('questHp','bunker',361,598,'最大HP',300,true),
    { id:'thrust', parent:'bunker', x:646, y:634, icon:13, name:'パイルスラスト', finalName:'弩級肉弾撃',
      ...attack, power:[200,405,540,1020,2000], cooldown:[30,30,24,24,18], mp:22, finalDefense:true,
      threat:[0,0,0,0,14], effect:paralyze,
      finalEffect:'防御力に応じて物理ダメージを与え、敵を引きつけます。' + provoke },

    // 右下の一心盾と継承。ここの継承HPは旧画面の通常マスの値。
    stat('hpRight','root',661,384,'最大HP',40),
    { id:'unity', parent:'hpRight', x:782, y:470, icon:14, name:'一心盾', finalName:'真なる盾守',
      ...buff, cast:0, finalType:'パッシブ', strength:[1,1,2,2,0], mp:[15,16,17,15,0], cooldown:[30,30,24,24,0],
      effect:i => shieldTime[i] + '秒間、ガード値が3倍になり、器用が' + dexLoss[i] + '%下がります。',
      finalEffect:'常にガード値が30%、ガード効果が10上がります。パッシブのためショートカットから外れます。',
      statBonus:i => i === 4 ? {flat:{ガード効果:10},percent:{ガード値:30}} :
        {duration:shieldTime[i] + '秒',percent:{ガード値:200,器用:-dexLoss[i]}} },
    stat('inheritHp','unity',903,557,'最大HP',40,true),
    stat('inheritDefense','inheritHp',903,375,'防御力',80,true),
    stat('hpBottom','inheritHp',810,641,'最大HP',40)
  ]
  // プレビューや保存スロットでも、表示する能力上昇と同じレベル別の割合を使う。
  function dpsModifiers(levels) {
    let physical = 0, defense = 0
    for (const n of nodes) {
      if (!n.modifiesDps || !levels[n.id]) continue
      const pct = n.statBonus(levels[n.id]-1)?.percent
      physical += pct?.攻撃力 || 0
      defense += pct?.防御力 || 0
    }
    return {physical, defense, magic:0, critical:0}
  }
  return {
    id:'guardian', name:'ガーディアン', english:'GUARDIAN', dpsModifiers,
    portrait:'assets/guardian-sketch.png', atlas:'assets/guardian-ink.svg',
    root:{id:'root',x:500,y:308,name:'ガーディアン',icon:15},
    stats:['防御力','ガード値','最大HP','防御効率','ガード効果','物理耐性','クリ耐性','器用','攻撃力','魔法威力'],
    summaryStats:['防御効率','ガード効果','物理耐性','クリ耐性','器用','攻撃力','魔法威力'],
    minWidth:920,minHeight:735,minNarrowWidth:430,narrowRatio:1.65,
    leftControls:['counter','heavy','stance','questHp','inheritDefense','inheritHp','unity'],
    narrowLeftControls:['counter','heavy','defense','fortress','questHp','inheritDefense','inheritHp','hpBottom','unity','thrust'],
    narrow:{
      hpTop:[500,162],roar:[500,48],warCry:[123,106],cover:[123,204],rally:[315,226],
      counter:[828,113],heavy:[828,219],
      root:[500,302],stance:[285,405],defense:[323,503],wall:[114,569],
      defenseUp:[105,488],focus:[111,313],defenseDown:[110,657],fortress:[250,728],
      charge:[500,437],needle:[500,546],bunker:[500,729],questHp:[364,634],thrust:[629,638],
      hpRight:[671,378],unity:[779,477],inheritHp:[891,581],inheritDefense:[891,324],hpBottom:[846,683]
    },
    nodes:nodes.map(n => ({max:5,cast:0,cooldown:0,...n}))
  }
})()
if (typeof module !== 'undefined') module.exports = guardian
