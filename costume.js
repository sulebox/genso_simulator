'use strict'

// GENSOwiki「LRオシャレ装備/SRオシャレ装備専用スキル一覧」。装備の持ち替えを前提に1スキル1件。
// 威力は敵1体への直接攻撃の合計。属性と、ダメージが参照するステータスは別。
class CostumeSkills {
  static skills = [
    { id:'shining', item:'王道の細剣', name:'シャイニングソード', element:'光',
      power:900, cast:1.8, cooldown:60, mp:40, effect:'60秒間、自分の命中を5%上げる。' },
    { id:'thrust', item:'ソウルランス', name:'ライトニングスラスト', element:'風',
      power:944, hits:2, cast:1.8, cooldown:60, mp:65 },
    { id:'purge', item:'竜口銃', name:'パージカッター', element:'物理',
      power:944, hits:2, cast:2, cooldown:60, mp:65 },
    { id:'headshot', item:'ハイビームライフル', name:'ヘッドショット', element:'火',
      power:990, cast:2, cooldown:60, mp:70 },
    { id:'rebellion', item:'反逆の証', name:'破壊の剣撃', element:'物理',
      power:1050, hits:2, cast:1.8, cooldown:60, mp:65 },
    { id:'shadowless', item:'救国兵団の長剣', name:'無影剣', element:'物理',
      power:750, hits:5, cast:0, cooldown:60, mp:50, effect:'命中時、低確率でバーストゲージが大きく増える。' },
    { id:'cursed', item:'契約剣・黒之王', name:'カースドスラッシュ', element:'魔',
      power:1000, magicPower:500, hits:2, cast:1.8, cooldown:60, mp:40, effect:'60秒間、自分の速さを5%上げる。' },
    { id:'dark', item:'宵闇の杖', name:'暗黒の滴（しずく）', element:'闇',
      power:1400, magical:true, delayed:90, delayedHits:6, tick:10, cast:3.5, cooldown:60, mp:75 },
    { id:'water', item:'虜', name:'災厄の水流', element:'水',
      power:1400, magical:true, delayed:90, delayedHits:6, tick:10, cast:3.5, cooldown:60, mp:75 },
    { id:'freeze', item:'戦術兵器・絶', name:'フリーズランス', element:'水',
      power:1400, magical:true, cast:4.5, cooldown:120, mp:80, effect:'最大4体を攻撃。60秒間、相手の速さを5%下げる。' },
    { id:'firefly', item:'華蝶扇『緋風』', name:'神閃夜光蟲', element:'闇',
      power:1500, hits:5, maxHits:true, magical:true, cast:4.5, cooldown:120, mp:80,
      effect:'範囲内に最大5撃。20秒間、防御力を20%下げる。自動攻撃中はバーストゲージが増加。' },

    // LR 右手
    { id:'gungnir', rarity:'LR', item:'グングニル', name:'グングニール', element:'物理',
      power:1500, hits:3, cast:2, cooldown:60, mp:60, effect:'相手の攻撃を120秒間10%下げる。' },
    { id:'flame', rarity:'LR', item:'レーヴァテイン', name:'終末の炎', element:'火',
      power:1500, hits:2, delayed:1800, delayedHits:12, tick:8, cast:2, cooldown:60, mp:65 },
    { id:'hammer', rarity:'LR', item:'トールハンマー', name:'破砕の雷', element:'風',
      power:1200, cast:3, cooldown:100, mp:70, effect:'最大6体。麻痺が10秒間続く。' },
    { id:'nine', rarity:'LR', item:'ヴァルキリーブレイド', name:'ナインズハート', element:'光',
      power:1998, hits:3, magical:true, cast:4, cooldown:60, mp:80, effect:'相手の精神・知力を120秒間10%下げる。' },
    { id:'fairy', rarity:'LR', item:'妖精神のハルバード', name:'妖精の悪戯', element:'物理',
      power:1500, hits:5, cast:2, cooldown:60, mp:55, effect:'自分の防御＋10%、回避値＋200%（120秒）。' },
    { id:'horn', rarity:'LR', item:'未来書', name:'ギャラルホルン', element:'魔',
      power:2075, magical:true, delayed:960, delayedHits:12, tick:8, cast:5, cooldown:120, mp:100,
      effect:'最大8体。相手の攻撃・防御を96秒間10%下げる。' },
    { id:'death', rarity:'LR', item:'黄泉神の大鎌', name:'死への誘い', element:'闇',
      power:2000, magical:true, cast:2, cooldown:60, mp:60, effect:'与ダメージの3%分のHPを吸収。' },
    { id:'trick', rarity:'LR', item:'狡知神の蛇杖', name:'トリックオアデリート', element:'魔',
      power:2000, magical:true, cast:4, cooldown:60, mp:80,
      effect:'確率で自己強化（腕力・知力・器用・精神・魔法攻撃＋10%、攻撃＋1000、120秒）や回復（300）が発動。' },
    { id:'thunder', rarity:'LR', item:'雷霆', name:'雷霆', element:'風',
      power:2025, magical:true, cast:5, cooldown:120, mp:90, effect:'最大8体。味方の麻痺耐性＋100（120秒）。' },
    { id:'creation', rarity:'LR', item:'原初の大鎌', name:'天地創造', element:'土',
      power:2000, magical:true, cast:5, cooldown:120, mp:95, effect:'最大10体。相手の器用・速さを120秒間10%下げる。' },
    { id:'bident', rarity:'LR', item:'バイデント・凶', name:'黒竜冥界破', element:'闇',
      power:1500, cast:2, cooldown:60, mp:60,
      effect:'相手の攻撃・知力を10%吸収。自分の腕力・知力・魔法威力＋10%、攻撃＋1000（120秒）。' },
    { id:'tidal', rarity:'LR', item:'海王神の三叉槍', name:'タイダルスプラッシュ', element:'水',
      power:2100, magical:true, cast:5, cooldown:120, mp:100, effect:'最大8体。自分のHPも回復（100）。' },
    { id:'sun', rarity:'LR', item:'雅楽賛歌', name:'サンバースト', element:'火',
      power:2200, magical:true, cast:4, cooldown:60, mp:80 },
    { id:'impact', rarity:'LR', item:'一槍千勝', name:'ラストインパクト', element:'物理',
      power:1200, cast:2.5, cooldown:120, mp:70, effect:'最大6体。自分の速さ＋10%、クリティカル率＋100（120秒）。' },
    { id:'moon', rarity:'LR', item:'月影絶手', name:'ムーンライトシュート', element:'魔',
      power:1520, hits:4, cast:2, cooldown:60, mp:50, effect:'自分の器用＋10%、攻撃速度＋100（120秒）。' },

    // SR セット
    { id:'dragon', slot:'セット', item:'竜騎士', name:'ドラゴンスラッシュ', element:'風',
      power:944, hits:2, cast:1.8, cooldown:60, mp:40 },
    { id:'blaze', slot:'セット', item:'魔術師', name:'ブレイズストーム', element:'火',
      power:1500, magical:true, cast:3.5, cooldown:120, mp:75, effect:'最大5体を攻撃。' },
    { id:'iron', slot:'セット', item:'格闘家', name:'アイアンフィスト', element:'物理',
      power:990, hits:5, cast:1.8, cooldown:60, mp:40 },
    { id:'rip', slot:'セット', item:'バーサーカー', name:'切り裂き王', element:'土',
      power:944, hits:2, cast:1.8, cooldown:120, mp:75, effect:'周囲の敵を攻撃。' },
    { id:'soul', slot:'セット', item:'銃士', name:'ソウルシュート', element:'魔',
      power:990, cast:2, cooldown:60, mp:40 },
    { id:'blizzard', slot:'セット', item:'アーチャー', name:'ブリザードアロー', element:'水',
      power:945, hits:3, cast:3, cooldown:120, mp:80, effect:'最大7体を攻撃。' },

    // 回復・補助は効果を確認して保存できる。直接攻撃の時間配分には含めない。
    { id:'gram', rarity:'LR', item:'グラム', name:'ドラゴンスレイヤー', cast:2, cooldown:120, mp:50,
      effect:'自分の攻撃・防御＋20%、攻撃速度＋150、攻撃＋1000（120秒）。' },
    { id:'fate', rarity:'LR', item:'ユグドラシル', name:'運命の歯車', cast:3, cooldown:120, mp:100,
      effect:'自分と味方のHP・状態異常を全回復し、戦闘不能の味方を蘇生。' },
    { id:'lady', rarity:'LR', item:'結の錫杖', name:'貴婦人の祝福', cast:2, cooldown:120, mp:180,
      effect:'味方に一度だけ復活する効果を付与。8秒ごとにHP80・MP40を15回回復。' },
    { id:'earth', rarity:'LR', item:'豊穣の息吹', name:'豊穣なる大地', cast:2, cooldown:120, mp:75,
      effect:'HP回復（300）と、防御・精神＋10%、土・風耐性＋100（120秒）。' },
    { id:'beauty', rarity:'LR', item:'優雅愛槍', name:'美の降臨', cast:2, cooldown:120, mp:65,
      effect:'味方の毒・麻痺・沈黙・睡眠・移動不可・鈍足耐性＋150、ガード値＋50。物理・ガードのカウンターを付与（60秒）。' },
    { id:'baton', item:'ダンシングバトン', name:'緋恋の舞', cast:3, cooldown:120, mp:120,
      effect:'味方の攻撃速度＋100（60秒）。10秒ごとにMP45を6回回復。' },
    { id:'glory', item:'騎士道の剣', name:'騎士の栄光', cast:2, cooldown:120, mp:60,
      effect:'挑発（15）。味方の防御＋5%（60秒）、10秒ごとにHP110を6回回復。' },
    { id:'signal', item:'魔道マスケット', name:'進撃の号砲', cast:3, cooldown:120, mp:60,
      effect:'味方の腕力・知力・魔法威力＋5%、攻撃＋500（180秒）。10秒ごとにHP20を18回回復。' },
    { id:'seal', item:'神罰の剣', name:'守護の聖印', cast:3, cooldown:120, mp:120,
      effect:'味方の闇耐性＋50（180秒）。10秒ごとにMP15を18回回復。' },
    { id:'wind', item:'マイナー軍のエネルギー銃', name:'風属性弾装填', cast:3, cooldown:180, mp:60,
      effect:'自分の通常攻撃に風属性を付与（60秒）。' },
    { id:'spring', item:'芽吹きの杖', name:'春の訪れ', cast:3, cooldown:120, mp:120,
      effect:'味方の風耐性＋50（180秒）。10秒ごとにMP15を18回回復。' },
    { id:'dance', slot:'頭', item:'商人の笠帽子', name:'闘舞の陣', cast:3, cooldown:120, mp:60,
      effect:'味方の腕力・知力＋5%（120秒）。' },
    { id:'boost', slot:'頭', item:'マイナー軍のマスク', name:'魔力ブースト', cast:0, cooldown:60, mp:50,
      effect:'15秒以内に次のスキルを使うと、その魔法威力が30%上昇。1回で解除。' },
    { id:'donpen', slot:'肩', item:'METAドンペン', name:'情熱応援', cast:3, cooldown:120, mp:60,
      effect:'味方の速さ・器用＋10%（120秒）。' },
    { id:'heal', slot:'セット', item:'僧侶', name:'ヒーリングシャイン', cast:2, cooldown:60, mp:60,
      effect:'味方全員のHPを回復（25）。' },
    { id:'blessing', slot:'セット', item:'ダンサー', name:'祝福の舞踊', cast:3, cooldown:120, mp:60,
      effect:'味方の攻撃＋500。10秒ごとにHP36を18回回復。' },
    { id:'holy', slot:'セット', item:'聖騎士', name:'ホーリーレイ', cast:3, cooldown:120, mp:30,
      effect:'10秒ごとに18回、味方の闇耐性＋50と防御＋1500を付与。' },
    { id:'darkKnight', slot:'セット', item:'闇騎士', name:'黒魔の支配', cast:3, cooldown:60, mp:40,
      effect:'相手の光耐性を100、攻撃を5%下げる（60秒）。' }
  ].map(n => ({max:1, rarity:'SR', slot:'右手', effect:'', ...n,
    type:!n.power ? '補助' : n.magical ? '魔法' : n.magicPower ? '複合' : '物理'}))

  // 詠唱ありの攻撃に使う時間の仮定。
  static defaultTime = 1
  static defaultInterval = 10
  static intervals = Array.from({length:61}, (_, i) => i) // 0 は共通の回数制限なし
  static actionTimes = Array.from({length:16}, (_, i) => (5 + i) / 10)
  static swapTimes = [0, 0.5, 1, 1.5, 2, 3]

  static valid({costumes = [], actionTime = this.defaultTime, swapTime = this.defaultTime,
    costumeInterval = this.defaultInterval}) {
    return this.intervals.includes(costumeInterval) && this.actionTimes.includes(actionTime) && this.swapTimes.includes(swapTime) &&
      Array.isArray(costumes) && costumes.length <= this.skills.length &&
      new Set(costumes).size === costumes.length && costumes.every(id => this.skills.some(n => n.id === id))
  }

  // 長期平均の1秒を配分する。職業・継承で実際に採用した再使用待ちのある技を優先。
  // 連発魔法がある場合は、同じ時間で撃てた分を差し引いた純増だけを集計する。
  static rotation(Tree, report, build) {
    const { costumes = [], actionTime = this.defaultTime, swapTime = this.defaultTime } = build
    const interval = build.costumeInterval ?? this.defaultInterval
    const rateLimit = interval ? 1 / interval : Infinity
    const reserved = report.skills.reduce((sum, r) => {
      if (!r.contribution || r.repeatable) return sum
      return sum + Math.max(r.cast, actionTime) / (r.useInterval ?? r.interval)
    }, 0)
    const available = Math.max(0, 1 - reserved)
    const repeatDps = report.bestCast?.value ?? 0
    const rows = this.skills.filter(n => costumes.includes(n.id)).map(node => {
      const d = Tree.details(node, 1, false, false, false, build)
      const value = Tree.perSecond(d, report.factor, report.magicFactor)
      const row = {node, instant:d.instant, duration:0, interval:d.interval, value, net:0, rate:0, contribution:0}
      if (!d.power) return row
      // 無詠唱攻撃は自身の再使用だけを待つ。連発を止めず、持ち替えも共通枠も消費しない。
      if (d.instant) return {...row, net:value * d.cooldown, rate:1 / d.cooldown, contribution:value}
      const duration = Math.max(d.cast, actionTime) + swapTime
      return {...row, duration, net:value * d.interval - repeatDps * duration}
    })
    const casts = rows.filter(r => r.duration > 0)
    const rates = this.allocate(casts, available, rateLimit)
    const instantGain = rows.reduce((sum,r) => sum + (r.instant ? r.contribution : 0), 0)
    let used = 0, rate = 0, gain = instantGain
    casts.forEach((r, i) => {
      r.rate = rates[i]
      r.contribution = r.rate * r.net
      used += r.rate * r.duration
      rate += r.rate
      gain += r.contribution
    })
    return { rows, available, used, rate, rateLimit, instantGain, gain }
  }

  // 詠唱ありの攻撃だけで使用時間と使用回数を共有。各装備は詠唱＋再使用の間隔を守る。
  // まず時間だけを制約に、1秒あたりの純増が大きい順に配分する。
  static allocate(rows, available, rateLimit) {
    function plan(penalty) {
      const order = rows.map((r,i) => ({i, score:(r.net - penalty) / r.duration}))
        .sort((a,b) => b.score - a.score)
      const rates = Array(rows.length).fill(0)
      let time = available, rate = 0
      for (const {i,score} of order) {
        if (time <= 0 || score <= 0) break
        const {duration,interval} = rows[i]
        rates[i] = Math.min(time / duration, 1 / interval)
        time -= rates[i] * duration
        rate += rates[i]
      }
      return {rates,rate}
    }

    let over = plan(0)
    if (over.rate <= rateLimit) return over.rates

    // 回数が足りないときは、1回ごとの仮のコストを上げて高威力の技を優先。
    // 上限をまたぐ2通りの配分を混ぜて、時間内で使える回数をちょうど満たす。
    let low = 0, high = Math.max(...rows.map(r => r.net))
    let under = plan(high)
    for (let step = 0; step < 48; step++) {
      const mid = (low + high) / 2
      const next = plan(mid)
      if (next.rate > rateLimit) {
        low = mid
        over = next
      } else {
        high = mid
        under = next
      }
    }
    const weight = (rateLimit - under.rate) / (over.rate - under.rate)
    return under.rates.map((v,i) => v + weight * (over.rates[i] - v))
  }
}

if (typeof module !== 'undefined') module.exports = CostumeSkills
