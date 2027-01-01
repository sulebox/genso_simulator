// 配列の順は Lv.1 → Lv.5。威力は1回の発動の合計値。影歩撃はRe:birthのゲーム画面を参照。
// parent は「シーフ」からたどった時に、直前に必要になるマス。
const thief = (() => {
  const attack = { type: '物理攻撃', cast: 0 }
  const buff = { type: '強化魔法', cast: 2, cooldown: 0 }
  const stance = [50, 100, 170, 250]
  const formation = [50, 80, 120, 160, 140]
  const evasion = [200, 250, 300, 400, 300]
  const evasionRate = [0, 5, 10, 10, 10]
  function passive(id, parent, x, y, stat, inherited = false) {
    const amount = stat === '器用' ? 150 : 40
    const name = (inherited ? '[継承]' : '') + stat + '+' + amount
    return {
      id, parent, x, y, name, stat, amount, inherited,
      icon: inherited ? 14 : stat === '速さ' ? 13 : 12,
      type: 'パッシブ', max: 1,
      effect: inherited
        ? `${stat}が${amount}上昇します。ほかの職業に転職したあとも、この効果は続きます。`
        : `シーフの${stat}が${amount}上昇します。解放すると常に効果を発揮します。`
    }
  }

  const nodes = [
    { id: 'feint', parent: 'root', x: 365, y: 458, icon: 0,
      name: 'フェイントアタック', finalName: '殺しの前撃', ...attack,
      power: [200, 254, 276, 338, 260], hits: [2, 2, 2, 2, 1],
      mp: [14, 16, 16, 18, 18], cooldown: [10, 10, 8, 8, 8],
      effect: 'フェイントで敵の隙を突き、素早く2回攻撃します。',
      finalEffect: '一撃を加え、相手のクリティカル耐性を1.5秒間大幅に下げます。'
    },
    { id: 'insight', parent: 'root', x: 765, y: 375, icon: 1,
      name: '盗賊の心得', finalName: '盗賊の見切り', ...buff,
      dpsBonus: 0.08, // DPS2!O41
      mp: [9, 11, 15, 19, 0], strength: [1, 1, 2, 2, null],
      effect: i => `10分間、自分の速さと攻撃力がそれぞれ${stance[i]}上昇します。`,
      finalType: 'パッシブ', finalEffect: '速さが20%、攻撃力が8%上昇します。常時発動に変わり、ショートカットから外れます。',
      statBonus: i => i === 4
        ? { percent: { 速さ: 20, 攻撃力: 8 } }
        : { duration: '10分', flat: { 速さ: stance[i], 攻撃力: stance[i] } }
    },
    { id: 'shadow', parent: 'feint', x: 216, y: 375, icon: 2,
      name: '影歩撃', finalName: '影没', ...attack,
      power: [126, 165, 180, 234, 260], mp: [9, 11, 11, 13, 20], cooldown: [8, 8, 6.5, 6.5, 16],
      effect: '命中補正+20の闇属性攻撃。隠密中に使うと、一定の確率で敵を麻痺させます。',
      finalEffect: '命中補正+20の闇属性攻撃のあと、隠密状態に入ります。すでに隠密中なら、一定の確率で敵を麻痺させます。'
    },
    { id: 'seal', parent: 'shadow', x: 365, y: 285, icon: 3,
      name: '魔封撃', finalName: '術者殺し', ...attack,
      power: [180, 242, 312, 390, 455], mp: [17, 18, 19, 20, 21], cooldown: [30, 24, 20, 16, 18],
      effect: '物理ダメージを与え、敵のスキル使用を40秒間封じます。',
      finalEffect: '物理ダメージとともに敵のスキルを20秒間封じ、強度1の強化魔法を1つ解除します。'
    },
    passive('attackUpper', 'seal', 389, 183, '攻撃力'),
    { id: 'sleep', parent: 'attackUpper', x: 513, y: 110, icon: 5,
      name: '影当身', finalName: '永き眠りへの誘い', ...attack,
      power: [150, 193, 240, 293, 325], mp: [13, 14, 15, 16, 17], cooldown: [20, 16, 13, 10, 15],
      effect: '命中補正+20の物理攻撃で敵を20秒間眠らせます。隠密中は一定の確率で麻痺も与えます。',
      finalEffect: '命中補正+20の物理攻撃で敵を15秒間眠らせます。隠密中なら、さらに敵の現在HPの1%を削ります。'
    },
    { id: 'snare', parent: 'sleep', x: 711, y: 56, icon: 6,
      name: '足がらみ', finalName: 'アキレスブレイク', ...attack,
      power: [150, 220, 300, 390, 390], mp: [25, 27, 29, 31, 28], cooldown: 13,
      effect: '命中補正+10の魔属性攻撃。敵の移動を遅くし、30秒間、速さを33%下げます。',
      finalEffect: '命中補正+10の魔属性攻撃。敵の移動を遅くし、15秒間、速さを80%下げます。'
    },
    passive('attackLeft', 'shadow', 216, 274, '攻撃力'),
    { id: 'vital', parent: 'attackLeft', x: 202, y: 146, icon: 4,
      name: '急所攻撃', finalName: 'ハートスキューア', ...attack,
      power: [300, 363, 396, 468, 325], hits: [3, 3, 3, 3, 1],
      mp: [20, 22, 22, 25, 25], cooldown: [10, 10, 8, 8, 6],
      effect: '敵の急所を狙い、物理属性の攻撃を3回連続で繰り出します。',
      finalEffect: '急所を狙った、命中補正+100の物理攻撃を1回行います。'
    },
    passive('inheritAttack', 'vital', 402, 64, '攻撃力', true),

    { id: 'gale', parent: 'insight', x: 765, y: 508, icon: 7,
      name: '疾風の陣', finalName: '砂嵐の陣', ...buff,
      affectsMagic: true, dpsBonus: 0.5 / 2 * 0.5, // DPS2!O44
      mp: [10, 14, 17, 20, 20], strength: 1,
      statBonus: i => ({ duration: '10分', flat: { 速さ: formation[i], 器用: formation[i] } }),
      effect: i => `10分間、対象の器用と速さがそれぞれ${formation[i]}上昇します。${i === 4 ? '物理・魔法のクリティカル倍率も各0.5上がります。' : ''}`
    },
    passive('speedRight', 'gale', 897, 375, '速さ'),
    passive('inheritSpeed', 'speedRight', 897, 251, '速さ', true),
    passive('speedMiddle', 'insight', 638, 460, '速さ'),
    { id: 'feign', parent: 'speedMiddle', x: 505, y: 550, icon: 8,
      name: 'フェイクデス', finalName: '擬死再生', type: '隠密', cast: 0,
      mp: [16, 16, 16, 17, 17], cooldown: [30, 30, 30, 30, 15], strength: [1, 1, 3, 3, 3],
      effect: i => `死んだふりで${i ? 90 : 60}秒間、敵の標的から外れます。移動や被弾で解除されます。${i === 3 ? '15秒ごとに精神に応じてHPを回復します。' : ''}`,
      finalEffect: '30秒間、死んだふりで狙われなくなり、10秒ごとに精神に応じてHPを回復します。移動や被弾で解除されます。'
    },
    passive('attackLower', 'feign', 355, 620, '攻撃力'),
    { id: 'aura', parent: 'attackLower', x: 244, y: 700, icon: 10,
      name: 'オーラスナッチ', finalName: 'オーラジャック', type: '解呪', cast: 2,
      mp: 22, cooldown: [25, 20, 20, 20, 20],
      effect: i => `敵にかかっている強度${i === 3 ? '2以下' : '1'}の強化魔法をランダムに${i < 2 ? '1つ' : '最大2つ'}解除。一定の確率で自分に強度1の強化魔法がかかります。`,
      finalEffect: '敵の強化魔法から強度2以下のものをランダムに1つ解除。高い確率で自分に強度1の強化魔法がかかります。'
    },
    passive('inheritDex', 'aura', 151, 592, '器用', true),
    { id: 'dodge', parent: 'speedMiddle', x: 638, y: 594, icon: 9,
      name: '盗賊の身かわし', finalName: '盗賊の神業', ...buff,
      mp: [17, 19, 21, 24, 24], strength: [2, 2, 2, 2, 1],
      statBonus: i => ({
        duration: i === 4 ? '1分' : '3分', flat: { 速さ: evasion[i] },
        percent: evasionRate[i] ? { 速さ: evasionRate[i] } : {}
      }),
      effect: i => `${i === 4 ? 1 : 3}分間、速さが${evasion[i]}${evasionRate[i] ? 'と' + evasionRate[i] + '%' : ''}上昇します。${i === 4 ? 'さらに攻撃を回避するたびに、50%の確率で反撃します。' : ''}`
    },
    passive('speedLower', 'dodge', 492, 680, '速さ'),
    { id: 'rush', parent: 'speedLower', x: 622, y: 728, icon: 11,
      name: 'ラッシュ', finalName: 'アドレナリン・ハイ', ...buff, cast: 0,
      dpsBonus: 0.125, // DPS2!O50
      statBonus: i => i === 4 ? { duration: '30秒', percent: { 攻撃力: 20 } } : null,
      mp: [61, 64, 64, 66, 61], cooldown: [60, 60, 48, 48, 48], strength: [1, 1, 2, 2, 2],
      effect: i => `${[25,35,35,45][i]}秒間、右手の武器で攻撃する速度が上昇します。`,
      finalEffect: '30秒間、右手の攻撃が速くなり、同時に攻撃力も20%上昇します。'
    }
  ]

  return {
    id: 'thief', name: 'シーフ', english: 'THIEF',
    stats:['攻撃力','速さ','器用'],
    portrait: 'assets/thief-sketch.png', atlas: 'assets/skills-ink.svg',
    root: { id: 'root', x: 509, y: 375, name: 'シーフ', icon: 15 },
    leftControls: ['attackUpper','aura','speedMiddle','attackLower','speedLower'],
    narrowLeftControls: ['attackUpper','feint','insight','speedMiddle','attackLower','speedLower','feign','inheritSpeed'],
    // 縦長の画面では、Lv.5の長い名前の分だけ枝の間隔を広げる。
    narrow: {
      inheritAttack: [285, 60], vital: [136, 150], attackLeft: [166, 269],
      shadow: [147, 375], feint: [336, 451], root: [486, 375],
      seal: [352, 280], attackUpper: [372, 179], sleep: [526, 116], snare: [803, 55],
      insight: [733, 375], gale: [810, 485], speedRight: [875, 375],
      inheritSpeed: [880, 251], speedMiddle: [671, 484], feign: [463, 559],
      attackLower: [325, 638], aura: [143, 725], inheritDex: [115, 591],
      dodge: [653, 601], speedLower: [506, 680], rush: [678, 718]
    },
    nodes: nodes.map(node => ({ max: 5, ...node }))
  }
})()

if (typeof module !== 'undefined') module.exports = thief
