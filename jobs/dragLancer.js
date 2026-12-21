// エレナイR skill-draglancer。12月13日の威力修正表にはランサーの行なし。
// 朱雀のかまえはモンクのスキル。ツリーにないため収録しない。
const dragLancer = (({tree,stat,mixed}) => {
  const physical = {type:'物理攻撃'}
  const first = [15,14,13,12,12], next = [20,18,16,14,15]
  const arm = [100,150,200,300,250]
  const rage = [10,13,16,20,10], penalty = [30,30,30,40,40], armor = [10,20,30,40,0]
  function rates(id,i) {
    if (id === 'rage') return {攻撃力:rage[i],防御力:-penalty[i],...i === 4 && {魔法威力:15}}
    return {攻撃力:-penalty[i],...i < 4 && {防御力:armor[i]}}
  }
  function dpsModifiers(levels, speed, stealth, stance) {
    const r = stance && levels[stance] ? rates(stance,levels[stance]-1) : {}
    return {physical:r.攻撃力 || 0,magic:r.魔法威力 || 0,defense:r.防御力 || 0,critical:0}
  }
  const nodes = [
    // 左の攻撃力から突きと範囲攻撃に分岐
    stat('attack','root',343,396,'攻撃力'),
    stat('attackLeft','attack',202,319,'攻撃力'),
    {id:'groundBreak',parent:'attackLeft',x:194,y:198,icon:0,...physical,
      name:'グランドブレイク',finalName:'岩咬鳴',finalType:'魔法攻撃',
      mp:[11,14,16,18,22],cooldown:[30,24,19,15,15],power:[150,200,250,300,464],magicPower:[0,0,0,0,464],
      effect:'土属性で攻撃し、敵の移動速度と速さを30秒間下げます。',
      finalEffect:'土属性の魔法で攻撃し、敵の移動速度と速さを30秒間下げます。'},
    {id:'groundCharge',parent:'groundBreak',x:347,y:132,icon:1,...physical,
      name:'グランドチャージ',finalName:'砕地衝',mp:[22,28,28,33,40],cast:[5,5,5,5,4],
      power:[350,420,490,560,600],finalDefense:true,
      effect:'力をためて土属性の突きを放ちます。',
      finalEffect:'自分の防御力を使って物理属性の一撃を放ちます。'},
    {id:'overstrike',parent:'groundCharge',x:501,y:46,icon:2,...physical,
      name:'オーバーストライク',finalName:'拝光邪滅突',mp:[36,42,42,49,55],
      cast:[6,6,6,6,7],cooldown:[1,1,1,1,0],power:[500,600,700,800,800],
      effect:'槍に光を集め、光属性のダメージを与えます。',
      finalEffect:'命中補正+300の光属性攻撃です。詠唱が終わると続けて使えます。'},
    {id:'chargeBreak',parent:'overstrike',x:686,y:54,icon:3,...physical,
      name:'チャージブレイク',finalName:'地竜宿し・昇脈割山撃',mp:[50,58,58,64,73],
      cast:[7,7,7,7,11],cooldown:[10,10,8,8,0],power:[700,850,950,1100,1250],
      effect:'力をため、土属性で敵を貫きます。',
      finalEffect:'土属性の大技です。自動攻撃中に使うとバーストゲージが大きく増えます。'},
    {id:'tornado',parent:'attackLeft',x:105,y:427,icon:4,...physical,
      name:'ランサートルネード',finalName:'巨槍大嵐',mp:[17,19,21,24,27],
      cooldown:10,power:[100,120,140,160,200],defensePower:[0,0,0,0,100],hits:[1,1,1,1,2],
      effect:'槍を振り回し、周囲の敵全員に物理属性ダメージを与えます。',
      finalEffect:'範囲内の敵に、攻撃力を使う威力100の一撃と防御力を使う威力100の一撃を与えます。'},
    {id:'tail',parent:'tornado',x:131,y:577,icon:5,...physical,
      name:'ドラゴンテイル',finalName:'無残薙ぎ',mp:[39,44,44,50,55],
      cooldown:[30,30,24,24,24],power:[250,300,300,350,400],
      effect:'周囲をなぎ払い、範囲内の敵全員を土属性で攻撃します。',
      finalEffect:'周囲の敵全員を土属性で攻撃します。確率で自分と敵が麻痺します。'},

    // 右から中央へ戻る属性槍。MPの先の継承HPが「骨までしゃぶって」。
    {id:'wind',parent:'root',x:706,y:417,icon:6,name:'ウィンドインペイル',finalName:'禍風一閃',
      mp:[20,24,27,30,35],cooldown:first,...mixed([140,180,220,260,300],[160,192,230,276,317]),
      effect:'風属性の物理と魔法で攻撃し、敵の攻撃力を10秒間50下げます。',
      finalEffect:'風属性の物理と魔法で攻撃し、確率で敵の器用を15秒間半減させます。'},
    {id:'fire',parent:'wind',x:904,y:417,icon:7,name:'ファイアスラスト',finalName:'燃空一閃',
      mp:[22,26,29,32,37],cooldown:first,...mixed([142,184,226,268,310],[180,216,259,311,357]),
      effect:'火属性の物理と魔法で攻撃し、敵の防御力を10秒間200下げます。',
      finalEffect:'火属性の物理と魔法で攻撃し、確率で敵の速さを15秒間半減させます。'},
    stat('mp','fire',905,300,'最大MP'),
    stat('inheritDefense','mp',904,175,'防御力',80,true),
    {id:'pole',parent:'mp',x:757,y:268,icon:8,...physical,
      name:'ポールクラッシュ',finalName:'かんぬき打ち',mp:[7,10,10,14,15],
      cooldown:[12,12,10,10,8],power:[100,150,150,200,240],
      effect:i => (i === 4 ? '命中補正+50。' : '') + '物理属性で攻撃し、10秒間、敵のガード値を' +
        (i === 2 || i === 3 ? '50%と10下げます。' : '半減させます。')},
    stat('mpInner','pole',658,165,'最大MP'),
    {id:'sonic',parent:'mpInner',x:504,y:156,icon:9,name:'ソニックインペイル',finalName:'逆旋風絡め貫き',
      mp:[27,32,38,43,44],cooldown:next,...mixed([180,230,280,330,450],[213,245,282,324,0]),finalType:'物理攻撃',
      effect:'風属性の物理と魔法で攻撃し、敵の攻撃力を10秒間100下げます。',
      finalEffect:'風属性の物理攻撃に変わり、敵の攻撃力を10秒間100下げます。'},
    {id:'blaze',parent:'sonic',x:364,y:271,icon:10,name:'ブレイズスラスト',finalName:'大竜鱗落とし',
      mp:[28,33,39,44,47],cooldown:next,...mixed([183,236,289,342,462],[220,253,291,335,0]),finalType:'物理攻撃',
      effect:'火属性の物理と魔法で攻撃し、敵の防御力を10秒間400下げます。',
      finalEffect:'火属性の物理攻撃に変わり、敵の防御力を10秒間400下げます。'},
    stat('inheritHp','mpInner',553,304,'最大HP',300,true,true),

    // 右下の強化。レイジとスタンスのうち選択中の1つを使用。
    stat('hp','root',618,519,'最大HP'),
    {id:'tusk',parent:'hp',x:742,y:591,icon:11,type:'強化魔法',
      name:'ドラゴンタスク',finalName:'ドラゴン・モー',mp:24,cast:2,cooldown:10,strength:1,
      effect:i => `10分間、対象の腕力が${arm[i]}上がります。` +
        (i === 4 ? '物理属性でダメージを与えると、その3%分のHPを回復します。回復は30秒に1回までです。' : ''),
      statBonus:i => ({duration:'10分',flat:{腕力:arm[i]}})},
    stat('hpRight','tusk',904,546,'最大HP'),
    {id:'rage',parent:'hpRight',x:891,y:686,icon:12,type:'強化魔法',stance:true,modifiesDps:true,
      name:'ドラグレイジ',finalName:'天竜の憤激',mp:[6,8,10,14,11],strength:1,
      effect:i => `10秒間、自分の攻撃力が${rage[i]}%上がり、防御力が${penalty[i]}%下がります。` +
        (i === 4 ? '魔法威力も15%上がります。' : ''),
      statBonus:i => ({duration:'10秒',percent:rates('rage',i)})},
    {id:'stance',parent:'rage',x:569,y:704,icon:13,type:'強化魔法',stance:true,modifiesDps:true,
      name:'ドラグスタンス',finalName:'地竜の重圧',mp:[6,8,10,14,11],strength:1,
      effect:i => `10秒間、自分の防御力が${armor[i]}%上がり、攻撃力が${penalty[i]}%下がります。`,
      finalEffect:'10秒間、防御効率が7、ガード効果が10上がり、攻撃力が40%下がります。',
      statBonus:i => ({duration:'10秒',percent:rates('stance',i),flat:i === 4 ? {防御効率:7,ガード効果:10} : {}})},
    stat('inheritHpLower','stance',369,628,'最大HP',40,true)
  ]
  return tree({
    id:'dragLancer',name:'ドラグランサー',english:'DRAG LANCER',center:[500,426],
    portrait:'assets/dragLancer-sketch.png',atlas:'assets/dragLancer-ink.svg',
    dpsMode:'bestCast',dpsModifiers,exclusiveAtMax:true,stanceLabel:'強化',stats:['攻撃力','防御力','最大HP','腕力','最大MP','魔法威力','防御効率','ガード効果'],
    summaryStats:['腕力','最大MP','魔法威力','防御効率','ガード効果'],
    leftControls:['fire','pole','inheritDefense','mp','hpRight','rage','tusk','blaze'],
    narrowLeftControls:['groundBreak','groundCharge','chargeBreak','sonic','inheritDefense','fire','mp','rage','hpRight','hp','tusk'],
    narrow:{
      root:[457,452],attack:[222,393],attackLeft:[130,309],groundBreak:[127,208],groundCharge:[170,102],
      overstrike:[464,50],chargeBreak:[826,50],tornado:[138,477],tail:[141,604],
      wind:[682,449],fire:[888,357],mp:[889,261],inheritDefense:[875,153],
      pole:[649,304],mpInner:[617,214],sonic:[483,143],blaze:[373,248],inheritHp:[426,336],
      hp:[532,560],tusk:[747,602],hpRight:[919,491],rage:[877,706],stance:[509,706],inheritHpLower:[238,712]
    }
  }, nodes)
})(typeof module !== 'undefined' ? require('./dragons.js') : dragonSkills)
if (typeof module !== 'undefined') module.exports = dragLancer
