// GameWith NFT p6673 と12月13日の威力修正表（日本語版 64〜87行）。
// 黒猫の呪い・粘つくスライム酸・[継承]HPは未収録。手前の能力マスは残す。
const warlock = (() => {
  const statArt = {
    最大HP:['assets/cleric-stats.svg',1], 精神:['assets/cleric-stats.svg',2],
    最大MP:['assets/wizard-stats.svg',0], 知力:['assets/wizard-stats.svg',1]
  }
  function stat(id, parent, x, y, key, inherited = false) {
    const [atlas, icon] = inherited ? ['assets/skills-ink.svg',14] : statArt[key]
    const amount = inherited && key === '知力' ? 150 : 40
    return { id, parent, x, y, icon, atlas, stat:key, amount, inherited, max:1, type:'パッシブ',
      name:(inherited ? '[継承]' : '') + key.replace('最大','') + '+' + amount,
      effect:key + 'が' + amount + '上がります。' + (inherited ? '転職後も効果が続きます。' : 'ウォーロックの間は常に有効です。') }
  }

  const spell = {type:'魔法攻撃',magical:true}
  const drain = { ...spell, stealthDrain:3 }
  function absorb(amount = '') {
    return '闇属性で攻撃し、自分のHPを' + amount + '回復します。精神が高いほど回復量が増えます。'
  }
  const hp = [30,100,150,200,200], mind = [40,70,100,130,130]
  const defense = [200,200,400,400,500], darkness = [20,20,50,50,70]
  const cloakTime = [40,60,60,60,60], magic = [30,30,30,30,50], cost = [50,50,50,50,70]
  function dpsModifiers(levels, speed, stealthSkills) {
    return {physical:0, magic:stealthSkills.includes('cloak') && levels.cloak ? magic[levels.cloak-1] : 0, critical:0}
  }

  // 継続攻撃は最終回まで当たったときの合計威力を別記し、連発のDPSと分ける。
  function ice(water, ticks, physical = 0) {
    const total = water.map((w,i) => (w + (i === 4 ? physical : 0)) * ticks[i])
    return { type:'魔法攻撃', cast:2, cooldown:20, delayed:total, delayedHits:ticks,
      effect:i => {
        const mixed = i === 4 && physical
        const hit = '水属性の威力' + water[i] + (mixed ? 'と物理属性の威力' + physical : '')
        return `敵の周囲に吹雪を起こし、${hit}で5秒ごとに${ticks[i]}回攻撃します。` +
          (i === 4 && !mixed ? '吹雪の間は敵の速さも30下がります。' : '')
      } }
  }
  function corrosion(key, seconds, rate, fixed, damage) {
    return {type:'毒',finalType:'弱体化',cast:1,delayed:[...damage,0],
      effect:i => `${seconds[i]}秒間、敵の${key}を${rate[i]}%と${fixed[i]}下げます。毒が切れると威力${damage[i]}の土属性ダメージを与えます。`,
      finalEffect:`27秒間、敵の${key}を33%と${fixed[0]}下げます。効果が切れたときのダメージはありません。` }
  }
  const armsTime = [12,18,18,27,20], armsRate = [25,25,40,40,80], armsPower = [128,146,171,200,235]

  const nodes = [
    // 右上の吸収魔法。Lv.5で回復対象や詠唱、再使用が変わる。
    { id:'drain', parent:'root', x:644, y:350, icon:0, ...drain,
      name:'ドレイン', finalName:'マインドドレイン', power:[175,216,223,277,332],
      mp:[18,20,20,22,25], cast:[2,2,2,2,5], cooldown:[5,5,5,5,20],
      effect:i => absorb(i < 2 ? '少し' : ''),
      finalEffect:'闇属性で攻撃し、与えたダメージの1%分のMPを回復します。' },
    { id:'megaDrain', parent:'drain', x:779, y:267, icon:1, ...drain,
      name:'メガドレイン', finalName:'生命枯渇', power:[320,396,407,507,1117],
      mp:[33,38,42,47,55], cast:[2,2,2,2,5.5], cooldown:[5,5,5,5,0],
      effect:i => absorb(i >= 2 ? '大きく' : ''),
      finalEffect:'闇属性の一撃を放ちます。再使用待ちがなく、詠唱が終わると続けて使えます。通常時のHP回復はなくなります。' },
    { id:'gigaDrain', parent:'megaDrain', x:895, y:157, icon:2, ...drain,
      name:'ギガドレイン', finalName:'ダークネスドレイン', power:[530,655,674,840,1009],
      mp:[57,63,63,71,80], cast:[3,3,3,3,5], cooldown:[19,19,15,15,15],
      effect:i => absorb(i >= 2 ? '大きく' : ''),
      finalEffect:'闇属性で攻撃し、与えたダメージの9%分のHPを回復します。' },
    stat('inheritSpirit','megaDrain',912,359,'精神',true),

    // 上の氷と雷。双雷爆の2撃はどちらも確定。
    stat('mp','root',500,292,'最大MP'),
    { id:'iceBreath', parent:'mp', x:500, y:174, icon:3,
      name:'アイスブレス', finalName:'アイスカース', mp:[17,20,24,27,29],
      ...ice([42,53,54,68,74],[6,6,8,8,8]) },
    { id:'iceBlaze', parent:'iceBreath', x:355, y:62, icon:4,
      name:'アイスブレイズ', finalName:'アイスヘックス', mp:[28,32,37,41,49],
      ...ice([80,99,102,128,154],[7,7,9,9,5],132) },
    stat('inheritMp','iceBreath',500,45,'最大MP',true),
    { id:'thunder', parent:'iceBreath', x:672, y:65, icon:5, ...spell,
      name:'サンダーブレイク', finalName:'双雷爆', power:[340,350,440,457,548*2], hits:[1,1,1,1,2],
      mp:[43,43,49,49,99], cooldown:[40,32,32,25,25],
      effect:'命中補正+30。風属性の雷を落とし、確率で敵を15秒間麻痺させます。',
      finalEffect:'命中補正+20。風属性の雷を威力548で2回落とします。15秒間の麻痺を1撃ごとに判定します。' },

    // 左上の強化。隠密はスキルを使う時点の条件。闇への回帰では発動後に隠密になる。
    stat('intellect','root',361,365,'知力'),
    { id:'gospel', parent:'intellect', x:224, y:306, icon:6, type:'強化魔法',
      name:'闇の福音', finalName:'闇への回帰', strength:[1,1,2,2,2], stealthUntil:4,
      mp:[24,26,28,30,35], cast:2, cooldown:[0,0,0,0,30],
      effect:i => `10分間、最大HPが${hp[i]}、知力と精神が各${mind[i]}上がります。` +
        (i === 4 ? '使用後に隠密状態になります。' : '隠密時はさらに最大HPが10%、知力と精神が各20上がります。'),
      statBonus:(i,lowHp,speed,stealth) => {
        const hidden = stealth && i < 4
        const value = mind[i] + (hidden ? 20 : 0)
        return {duration:'10分',flat:{最大HP:hp[i],知力:value,精神:value},percent:hidden ? {最大HP:10} : {},
          note:i === 4 ? '使用後に隠密状態になります。' : hidden ? '隠密時の追加効果込み。' : ''}
      } },
    { id:'cloak', parent:'gospel', x:242, y:190, icon:7, type:'強化魔法',
      name:'死神の衣', finalName:'死神の法衣', strength:[1,1,2,2,2], modifiesDps:true, stealthUntil:5,
      mp:[20,23,26,30,40], cooldown:60,
      effect:i => `${cloakTime[i]}秒間、防御力が${defense[i]}、闇耐性が${darkness[i]}上がります。闇属性で攻撃すると、時々HPを${i >= 3 ? '大きく' : ''}吸収します。隠密時は魔法威力が${magic[i]}%上がり、終了時にHPの${cost[i]}%を失います。`,
      statBonus:(i,lowHp,speed,stealth) => ({duration:cloakTime[i]+'秒',flat:{防御力:defense[i],闇耐性:darkness[i]},
        percent:stealth ? {魔法威力:magic[i]} : {},note:stealth ? `効果終了時にHPの${cost[i]}%を失います。` : ''}) },
    stat('intellectLeft','gospel',80,245,'知力'),
    stat('inheritInt','gospel',86,384,'知力',true),

    // 左下の弱体化と睡眠。ドリームフォールから能力マスとソードブレイクに分岐。
    stat('spirit','root',360,503,'精神'),
    { id:'armor', parent:'spirit', x:222, y:535, icon:8,
      name:'アーマーブレイク', finalName:'アーマーコラプス', mp:[8,8,10,10,19], cooldown:7,
      ...corrosion('防御力',[12,18,18,18],[33,33,50,66],[1000,1000,1500,2000],[60,68,80,94]) },
    { id:'dream', parent:'armor', x:162, y:654, icon:9, type:'睡眠',
      name:'ドリームフォール', finalName:'ドリームトリップ', mp:66, cast:1, cooldown:[120,90,70,70,60],
      effect:i => '自分が眠り、範囲内の敵を25秒間眠らせます。ダメージを受けると解除されます。' + (i === 3 ? '自分は5秒で目を覚まします。' : ''),
      finalEffect:'自分が眠っている間、5秒ごとに範囲内の敵を眠らせます。ダメージを受けると睡眠が解けます。' },
    stat('mpLower','dream',499,604,'最大MP'),
    stat('hp','mpLower',782,513,'最大HP'),
    { id:'sword', parent:'dream', x:373, y:706, icon:10,
      name:'ソードブレイク', finalName:'ソードコラプス', mp:[13,15,15,17,30], cooldown:9,
      ...corrosion('攻撃力',[12,12,18,18],[33,40,40,50],[120,180,180,270],[80,91,107,125]) },
    { id:'arms', parent:'sword', x:582, y:706, icon:11, type:'毒',
      name:'ブレイクアームズ', finalName:'ディケイドアームズ',
      mp:[20,20,28,28,37], cast:[1,1,1,1,5], cooldown:[12,12,12,12,45], delayed:armsPower,
      effect:i => (i === 4 ? '20秒間、敵の攻撃力と防御力を各80%下げます。' :
        `${armsTime[i]}秒間、敵の攻撃力を${armsRate[i]}%と400、防御力を${armsRate[i]}%と1000下げます。`) +
        `毒が切れると威力${armsPower[i]}の土属性ダメージを与えます。` }
  ]
  return {
    id:'warlock',name:'ウォーロック',english:'WARLOCK',dpsMode:'bestCast',dpsModifiers,
    portrait:'assets/warlock-sketch.png',atlas:'assets/warlock-ink.svg',
    root:{id:'root',x:500,y:414,name:'ウォーロック',icon:15},
    stats:['知力','精神','最大HP','最大MP','防御力','闇耐性','魔法威力'],
    minWidth:920,minHeight:735,minNarrowWidth:430,narrowRatio:1.65,
    leftControls:['gigaDrain','inheritSpirit','armor','hp'],
    narrowLeftControls:['thunder','gigaDrain','inheritSpirit','drain','megaDrain','hp','arms'],
    narrow:{
      root:[500,426],mp:[498,299],iceBreath:[498,190],iceBlaze:[175,86],inheritMp:[498,44],thunder:[822,86],
      drain:[761,392],megaDrain:[755,272],gigaDrain:[844,169],inheritSpirit:[890,491],
      intellect:[267,387],gospel:[249,288],cloak:[209,177],intellectLeft:[85,392],inheritInt:[127,489],
      spirit:[284,509],armor:[244,608],dream:[157,703],sword:[472,715],arms:[808,715],
      mpLower:[562,608],hp:[851,568]
    },
    nodes:nodes.map(n => ({max:5,cast:0,cooldown:0,...n}))
  }
})()
if (typeof module !== 'undefined') module.exports = warlock
