// GameWith NFT p5961。攻撃魔法は敵1体あたりの威力で計算する。
const wizard = (() => {
  const spell = { type:'魔法攻撃', cooldown:0, magical:true }
  const buff = { type:'強化魔法', cast:2, cooldown:0 }
  const basic = [2,2.2,2.4,2.6,0], advanced = [4,4.4,4.8,5.2,8]
  const area = [30,30,24,24,24]
  const ten = '10分'
  const mana = [20,30,40,50], manaRate = [0,5,10,15]
  const def = [100,200,300,500], defRate = [20,20,25,25]
  const wisdom = [50,80,120,160,170]
  const poison = [24,30,37,46], ticks = [6,8,10,12]
  const shield = [50,50,75,75], resist = [30,50,50,50], seconds = [10,10,10,14]
  const burn = [128,154,154,185], burnHits = [3,3,4,5]
  const blast = [615,861,1205,1687,2362]
  const stat = (id, parent, x, y, key, inherited = false) => {
    const amount = key === '詠唱速度' ? 8 : 40
    const label = key === '最大MP' ? 'MP' : key
    return { id, parent, x, y, stat:key, amount, inherited, max:1, type:'パッシブ',
      name:(inherited ? '[継承]' : '') + label + '+' + amount,
      icon:inherited ? 14 : key === '最大MP' ? 0 : 1,
      atlas:inherited ? 'assets/skills-ink.svg' : 'assets/wizard-stats.svg',
      effect:key + 'が' + amount + '上がります。' + (inherited ? '転職後も効果が続きます。' : 'ウィザードの間は常に有効です。') }
  }
  const nodes = [
    { id:'fire', parent:'root', x:505, y:262, icon:0, ...spell,
      name:'ファイア', finalName:'ヘルファイア',
      power:[113,139,171,210,258], cast:basic, cooldown:[0,0,0,0,12], mp:[8,9,10,11,25],
      extra:[null,null,null,null,{power:516,hits:2}],
      effect:i => '火の玉を飛ばして、敵1体を火属性で攻撃します。命中補正+' + (20 + i * 5) + '。',
      finalEffect:'詠唱なしで火の玉を放ちます。命中補正+40。威力258の火属性攻撃が、確率でもう1回当たります。' },
    { id:'poison', parent:'root', x:355, y:445, icon:1, name:'ポイズン', finalName:'デッドリーベノム',
      type:'毒', cast:[1,1,1,1,5], cooldown:0, mp:[5,7,9,11,17],
      delayed:[...poison.map((p,i) => p*ticks[i]),0], delayedHits:ticks,
      effect:i => '敵を毒の霧で包み、威力' + poison[i] + 'の土属性ダメージを' + ticks[i] + '回与えます。',
      finalEffect:'毒の霧で敵の現在HPを1%ずつ、3回減らします。' },
    { id:'arcana', parent:'root', x:651, y:445, icon:2, ...buff,
      name:'術士の心得', finalName:'術士の魔力', finalType:'パッシブ',
      mp:[22,26,29,33,0], strength:[1,1,2,2,0],
      effect:i => '10分間、最大MPが+' + mana[i] + (manaRate[i] ? 'と+' + manaRate[i] + '%' : '') +
        '、防御力が+' + def[i] + 'と+' + defRate[i] + '%。魔法の障壁で自分を守ります。',
      finalEffect:'最大MPが常に20%上がり、火・水・風への耐性もそれぞれ20上がります。',
      statBonus:i => i === 4 ? {flat:{火耐性:20,水耐性:20,風耐性:20}, percent:{最大MP:20}} :
        {duration:ten,flat:{最大MP:mana[i],防御力:def[i]},percent:{最大MP:manaRate[i],防御力:defRate[i]}} },

    // 中央から上、さらに左へ伸びる攻撃魔法の枝
    { id:'thunder', parent:'fire', x:505, y:154, icon:3, ...spell,
      name:'サンダー', finalName:'クイックサンダー', power:[208,252,305,369,446],
      cast:basic, cooldown:[0,0,0,0,14], mp:[15,17,20,24,36],
      effect:'遠くの敵1体にも届く、風属性の落雷で攻撃します。',
      finalEffect:'遠くの敵に、詠唱なしで風属性の雷を落とします。' },
    { id:'frost', parent:'thunder', x:505, y:46, icon:4, ...spell,
      name:'フロスト', finalName:'フリートフロスト', power:[315,381,461,558,675],
      cast:[3,3.2,3.4,3.6,0], cooldown:[0,0,0,0,17], mp:[22,27,31,36,53],
      effect:'氷のつぶてで敵1体に水属性ダメージを与えます。',
      finalEffect:'詠唱なしで氷のつぶてを放ち、敵1体を水属性で攻撃します。' },
    { id:'firebolt', parent:'frost', x:374, y:92, icon:5, ...spell,
      name:'ファイアボルト', finalName:'ヘルフレイム',
      power:[540,653,790,956,1157], cast:advanced, mp:[41,47,53,59,71],
      extra:[null,null,null,null,{power:3389,hits:3}],
      effect:i => '炎の噴流で敵1体を攻撃します。火属性、命中補正+' + (10 + i * 5) + '。',
      finalEffect:'命中補正+30の火属性攻撃。炎が最大3回当たり、3ヒット時の合計威力は3389です。' },
    { id:'thunderBlast', parent:'firebolt', x:259, y:158, icon:6, ...spell,
      name:'サンダーブラスト', finalName:'サンダースコール', power:[648,778,934,1121,1256],
      cast:[4,4.4,4.8,5.2,12], mp:[51,60,69,77,105],
      effect:'遠くの敵1体に激しい雷を落として風属性ダメージを与えます。',
      finalEffect:'狙った敵とその周囲、合わせて最大3体を風属性の雷で攻撃します。' },
    { id:'frostStrike', parent:'thunderBlast', x:135, y:215, icon:7, ...spell,
      name:'フロストストライク', finalName:'フロストキャノン', power:[765,918,1102,1322,1586],
      hits:[1,1,1,1,2], cast:[5,5.3,5.6,5.9,6.5], mp:[62,72,82,92,103],
      effect:'氷塊をぶつけて敵1体を水属性で攻撃します。',
      finalEffect:'氷塊で水属性と土属性の2撃を与えます。威力はそれぞれ793です。' },
    { id:'blizzard', parent:'frostStrike', x:94, y:325, icon:8, ...spell,
      name:'ブリザード', finalName:'アバランチ', power:[393,550,770,1078,2188],
      hits:[1,1,1,1,2], cast:[6,7,8,9,10.5], cooldown:area, mp:[66,80,94,108,139],
      effect:i => '吹雪で' + (i > 1 ? '広い' : '') + '範囲の敵を最大8体まで巻き込み、水属性ダメージを与え、30秒間、移動速度と速さを半分にします。',
      finalEffect:'周囲の敵を最大8体まで攻撃します。敵1体につき水属性の威力1509と土属性の威力679です。' },
    { id:'explosion', parent:'blizzard', x:94, y:437, icon:9, ...spell,
      name:'エクスプロージョン', finalName:'イグニス・レイジ',
      power:blast, cast:[7,8,9,10,12], cooldown:area, mp:[135,149,149,164,172],
      extra:[...burn.map((p,i) => ({power:blast[i]+p*burnHits[i],hits:1+burnHits[i]})),null],
      effect:i => '範囲内の最大6体を威力' + blast[i] + 'の火属性で攻撃。確率で威力' + burn[i] + 'の追加ダメージが' + burnHits[i] + '回発生します。',
      finalEffect:'自分の周囲の最大6体に火属性ダメージ。確率で敵の現在HPを1%ずつ、5回減らします。' },

    // ポイズンから左下へ
    stat('mpLeft','poison',245,511,'最大MP'),
    { id:'freeze', parent:'mpLeft', x:96, y:572, icon:10, name:'フリーズ', finalName:'フリーズショック',
      type:'弱体化', cast:1, cooldown:15, mp:[16,16,16,16,20], delayed:[0,0,0,350,900], delayedHits:[0,0,0,1,6],
      effect:i => '30秒間、敵の移動を封じ、器用と速さを各30、クリティカル耐性を大幅に下げます。' +
        (i ? (i >= 2 ? '物理・火耐性も各' : '物理耐性も') + '100下げます。' : '') +
        '攻撃すると解除されます。' + (i === 3 ? '効果終了時に威力350の水属性攻撃が発生します。' : ''),
      finalEffect:'30秒間、敵の移動を封じ、器用と速さを各20、物理・火耐性を各50下げます。5秒ごとに威力150の水属性ダメージを与えます。' },
    stat('inheritMp','freeze',213,636,'最大MP',true),
    { id:'lesser', parent:'inheritMp', x:347, y:676, icon:11, name:'レッサーディスペル', finalName:'魔素回収',
      type:'解呪', cast:[1,2,3,4,5], cooldown:[3,2,1,0,10], mp:[6,6,6,6,9],
      effect:i => '敵の強度1の強化魔法を、ランダムに' + ['1～2','1～3','1～4','2～4'][i] + '個解除します。',
      finalEffect:'敵の強度1の強化魔法をランダムに1～2個解除し、自分の最大MPの3%を回復します。' },
    stat('intBottom','lesser',494,734,'知力'),
    stat('inheritInt','intBottom',636,736,'知力',true),
    { id:'dispel', parent:'inheritInt', x:764, y:666, icon:12, name:'ディスペル', finalName:'魔解奪',
      type:'解呪', cast:[2.5,4,4,6,10], cooldown:[10,10,8,8,20], mp:[15,17,17,20,21],
      effect:i => '敵の強度2以下の強化魔法をランダムに' + ['1～3','1～4','1～4','2～5'][i] + '個解除します。',
      finalEffect:'敵の強度2以下の強化魔法を2個解除し、自分の最大MPの5%を回復します。' },

    // 術士の心得から右に伸びる強化の枝
    stat('mpRight','arcana',776,507,'最大MP'),
    { id:'shield', parent:'mpRight', x:901, y:572, icon:13, ...buff,
      name:'マジックシールド', finalName:'マジックウォール',
      cast:0, cooldown:20, mp:[11,15,18,22,22], strength:[1,1,2,2,2],
      effect:i => seconds[i] + '秒間、魔法の盾でガード値を' + shield[i] + '、クリティカル耐性を' + resist[i] + '上げます。',
      finalEffect:'10秒間、魔法の盾で物理属性への耐性を100上げます。',
      statBonus:i => i === 4 ? {duration:'10秒',flat:{物理耐性:100}} :
        {duration:seconds[i] + '秒',flat:{ガード値:shield[i],クリ耐性:resist[i]}} },
    stat('intRight','shield',901,455,'知力'),
    { id:'guidance', parent:'intRight', x:901, y:341, icon:14, ...buff,
      name:'導きの光', finalName:'導師の皆伝', mp:[11,14,16,18,27], strength:1,
      effect:i => '10分間、味方1人の知力と精神をそれぞれ' + wisdom[i] + '上げます。',
      finalEffect:'3分間、味方1人の知力と精神を各170上げ、効果終了時に最大MPの15%を回復します。',
      statBonus:i => ({duration:i === 4 ? '3分' : ten,flat:{知力:wisdom[i],精神:wisdom[i]}}) },
    stat('mpTop','guidance',901,232,'最大MP'),
    stat('intTop','mpTop',901,122,'知力'),
    stat('inheritCast','intTop',755,59,'詠唱速度',true)
  ]
  return {
    id:'wizard', name:'ウィザード', english:'WIZARD', hitCondition:true, dpsMode:'bestCast',
    portrait:'assets/wizard-sketch.png', atlas:'assets/wizard-ink.svg',
    root:{id:'root', x:505, y:393, name:'ウィザード', icon:15},
    stats:['知力','最大MP','詠唱速度','精神','防御力','ガード値','クリ耐性','物理耐性','火耐性','水耐性','風耐性'],
    minWidth:820, minHeight:662, minNarrowWidth:406, narrowRatio:1.62,
    leftControls:['firebolt','thunderBlast','frostStrike','poison','mpLeft','freeze','inheritCast'],
    narrowLeftControls:['firebolt','freeze','lesser','intBottom','inheritInt','dispel','intTop','mpTop','guidance','intRight','arcana','mpRight','shield'],
    narrow:{
      root:[514,342], fire:[535,238], thunder:[535,140], frost:[535,46], firebolt:[317,78],
      thunderBlast:[155,151], frostStrike:[133,234], blizzard:[138,316], explosion:[139,399],
      poison:[351,456], mpLeft:[306,548], freeze:[141,559], inheritMp:[211,641],
      lesser:[350,716], intBottom:[509,657], inheritInt:[658,738], dispel:[821,669],
      arcana:[672,456], mpRight:[704,543], shield:[884,569], intRight:[886,449],
      guidance:[882,348], mpTop:[890,246], intTop:[890,145], inheritCast:[768,66]
    },
    nodes:nodes.map(n => ({max:5, ...n}))
  }
})()
if (typeof module !== 'undefined') module.exports = wizard
