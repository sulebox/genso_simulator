'use strict'

// 公式マーケットの右手・左手の固有値（statBreakdown.atkSpd.base）。
// 出品のない武器は取引履歴のNFTアイテムIDから statProfile の weaponDelay.base ÷ -10 を確認。
// https://market.genso.game/ja/marketplace/equipments
// https://market.genso.game/view-api/statProfile?nftItemId=10000000887
function makeWeapon([id, name, rarity, speed, jobs]) {
  return {id, name, rarity, speed, jobs:jobs.split(' ')}
}

class AttackGear {
  static weapon = [
    ['10000001192','暁','LR',37,'all'],
    ['177','ブーケソード','R',9,'all'],
    ['547','悪魔の爪','R',0,'all'],
    ['175','キングスアックス','SR',10,'all'],
    ['10000001193','白薔薇','SR',37,'all'],
    ['10000000888','レオパードクロー(右)','LR',8,'assassin'],
    ['10000000954','狩人の爪（右）','R',12,'assassin'],
    ['10000000999','アナザースタイルクロー','SR',12,'assassin'],
    ['10000000898','ウラウストレンジ','SR',12,'assassin'],
    ['10000000890','ロストエピソード','LR',14,'bishop'],
    ['10000000956','古老の呪文書','R',9,'bishop'],
    ['10000001001','アナザースタイルバイブル','SR',8,'bishop'],
    ['10000000900','シュメッタリウム','SR',8,'bishop'],
    ['10000000889','ディバインペタル','LR',8,'cleric'],
    ['10000000951','ボーダーメイス','R',9,'cleric'],
    ['10000001000','アナザースタイルメイス','SR',12,'cleric'],
    ['10000000899','クラウドソラス','SR',12,'cleric'],
    ['10000000969','ロストブルタリティ','LR',15,'dragBuster'],
    ['10000000975','アイアンエイミング','SR',13,'dragBuster'],
    ['10000001006','アナザースタイルマジックガン','SR',13,'dragBuster'],
    ['10000000981','ドラゴンバースト','SR',13,'dragBuster'],
    ['10000000970','ロストトラジック','LR',17,'dragLancer'],
    ['10000001007','アナザースタイルランス','SR',15,'dragLancer'],
    ['10000000982','ドラゴンバイト','SR',15,'dragLancer'],
    ['10000000976','凶の衝撃の長槍','SR',15,'dragLancer'],
    ['10000000971','ロストサベッジ(右)','LR',72,'dragSaber'],
    ['10000001008','アナザースタイルマチェット','SR',72,'dragSaber'],
    ['10000000977','グルカスラッシュ(右)','SR',72,'dragSaber'],
    ['10000000983','ドラゴンスラッシャー(右)','SR',65,'dragSaber'],
    ['10000000885','フルゾディック','LR',17,'fighter'],
    ['10000000949','ボーダーソード','R',9,'fighter'],
    ['10000000996','アナザースタイルブレイド','SR',18,'fighter'],
    ['10000000895','エンヴィアブレイド','SR',15,'fighter'],
    ['10000000962','ストリームレイダー','SR',13,'fighter thief guardian assassin monk'],
    ['10000000908','士官のフルーレ','SR',10,'fighter thief guardian assassin monk'],
    ['10000000886','三叉槍','LR',7,'guardian'],
    ['10000000953','デビルスピア','R',9,'guardian'],
    ['10000000997','アナザースタイルハルバード','SR',12,'guardian'],
    ['10000000896','スロウスガロン','SR',12,'guardian'],
    ['10000000894','ダフネメモリー','LR',49,'magicKnight'],
    ['10000000957','霊葉のレイピア','R',24,'magicKnight'],
    ['10000001005','アナザースタイルレイピア','SR',42,'magicKnight'],
    ['10000000904','ラストストック','SR',42,'magicKnight'],
    ['10000000893','アルギュルグローブ(右)','LR',21,'monk'],
    ['10000000958','バトルナックル（右）','R',11,'monk'],
    ['10000001004','アナザースタイルナックル','SR',18,'monk'],
    ['10000000903','グラトニウス・破','SR',18,'monk'],
    ['10000000887','マーダートラップ','LR',239,'thief'],
    ['10000000950','ボーダーナイフ','R',126,'thief'],
    ['10000000998','アナザースタイルダガー','SR',184,'thief'],
    ['10000000897','グリーダースタイル','SR',204,'thief'],
    ['10000000892','フェイスオブワンダー','LR',10,'warlock'],
    ['10000000955','コープスカーズワンド','R',9,'warlock'],
    ['10000001003','アナザースタイルワンド','SR',12,'warlock'],
    ['10000000902','テラーサーチャー','SR',12,'warlock'],
    ['10000000891','クレセントケイン','LR',7,'wizard'],
    ['10000000952','ボーダースタッフ','R',9,'wizard'],
    ['10000001002','アナザースタイルスタッフ','SR',15,'wizard'],
    ['10000000901','ルキフスクリム','SR',15,'wizard'],
    ['10000000967','知覚の杖','SR',3,'wizard cleric bishop warlock magicKnight'],
    ['10000000913','知覚棒','SR',7,'wizard cleric bishop warlock magicKnight'],
  ].map(makeWeapon)

  static left = [
    ['10000000343','密偵の鉤爪（左）','SR',10,'assassin'],
    ['10000001020','アナザースタイルシャムシール','SR',64,'dragSaber'],
    ['10000000984','ドラゴンスラッシャー(左)','SR',59,'dragSaber'],
    ['10000000995','竜誓のマチェット','SR',62,'dragSaber'],
    ['10000000946','グリーダーロック','SR',9,'thief assassin monk'],
    ['10000000968','知識の経典','SR',1,'wizard cleric bishop warlock magicKnight'],
    ['331','紫魂の書','SR',9,'all'],
    // 攻速が付かない装備も、選んだ名前を構成に保存する。
    ['10000000945','ジャルグダイア','SR',0,'fighter guardian magicKnight'],
    ['10000000947','ゴールデンバックラー','SR',0,'cleric bishop monk'],
    ['10000000948','伝記の写本','SR',0,'wizard warlock magicKnight'],
    ['10000000909','レイダンガーディー','SR',0,'fighter thief guardian assassin monk'],
    ['10000000914','ガーダー','SR',0,'wizard cleric bishop warlock magicKnight'],
    ['10000000963','インヴィディア','SR',0,'fighter thief guardian assassin monk'],
    ['10000000432','古代のワンド','SR',0,'cleric wizard warlock bishop dragBuster'],
    ['10000000442','中古のバトルシールド','SR',0,'fighter guardian magicKnight dragLancer'],
    ['10000000992','古の騎士の盾','SR',0,'dragLancer'],
    ['10000000993','竜誓のアームレット','SR',0,'dragBuster'],
    ['10000000994','竜誓のスヴェル','SR',0,'dragLancer'],
    ['10000001021','アナザースタイルシールド','SR',0,'dragLancer'],
    ['176','ライトニングシールド','SR',0,'all'],
    ['10000000443','バトルホイール','SR',0,'all'],
    ['169','シルバーガード','R',0,'all'],
    ['335','タートルシールド','R',0,'all'],
    ['397','スクショカメラ','R',0,'all'],
    ['408','星の杖','R',0,'all'],
    ['470','雪結晶盾','R',0,'all'],
  ].map(makeWeapon)

  // 右手オシャレの代表値。ダンシングバトンは30、トールハンマーは50。例外は直接入力。
  static costume = {N:10, R:20, SR:30, LR:50}
  static slots = ['weapon','left','costume']

  // 選択はIDまたはレアリティ、手入力は数値。空欄（null）と補正ゼロ（none）を区別する。
  static speed(slot, choice) {
    if (choice === 'none') return 0
    if (choice === null || typeof choice === 'number') return choice
    if (slot === 'costume') return Object.hasOwn(this.costume, choice) ? this.costume[choice] : undefined
    return this[slot].find(item => item.id === choice)?.speed
  }

  static matches(item, job) {
    return item.jobs.includes('all') || item.jobs.includes(job)
  }

  static valid(gear, job) {
    if (!gear || typeof gear !== 'object' || Array.isArray(gear)) return false
    return this.slots.every(slot => {
      const choice = gear[slot]
      if (choice === null || choice === 'none') return true
      if (typeof choice === 'number') return Number.isInteger(choice) && choice >= 0 && choice < 500
      if (typeof choice !== 'string') return false
      if (slot === 'costume') return Object.hasOwn(this.costume, choice)
      return this[slot].some(item => item.id === choice && this.matches(item, job))
    })
  }

  static base(gear) {
    const parts = this.slots.map(slot => this.speed(slot, gear[slot]))
    return parts.includes(null) ? null : parts.reduce((sum, speed) => sum + speed, 0)
  }

  static summary(gear) {
    return this.slots.map(slot => {
      const choice = gear[slot]
      if (choice == null || choice === 'none') return ''
      const label = {weapon:'右手',left:'左手',costume:'オシャレ'}[slot]
      if (typeof choice === 'number') return label + choice
      if (slot === 'costume') return label + choice
      return this[slot].find(item => item.id === choice).name
    }).filter(Boolean).join('・')
  }
}

if (typeof module !== 'undefined') module.exports = AttackGear
