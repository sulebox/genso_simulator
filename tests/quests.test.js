const { test } = require('node:test')
const assert = require('node:assert/strict')
const SkillTree = require('../tree.js')

// 骨までしゃぶって、美味しく飲むコツ、最強目指してコツコツとの順。
// ランサーの継承HPとバスターの継承知力はRe:birthのツリーで確認。
const rewards = [
  [require('../jobs/thief.js'), ['[継承]器用+150','足がらみ','ラッシュ'], ['追い風','深く突き立て！']],
  [require('../jobs/fighter.js'), ['[継承]防御効率+8','クリティカルカウンター','筋骨隆々'], ['決闘','フィットアーマー']],
  [require('../jobs/wizard.js'), ['[継承]詠唱速度+8','ブリザード','エクスプロージョン'], ['サンダーストーム','アーケインチャージ']],
  [require('../jobs/cleric.js'), ['[継承]HP+300','平和な心','慈悲の博愛'], ['七色の守護の泡','クルセイド']],
  [require('../jobs/monk.js'), ['[継承]精神+150','気脈掌','聖魔群狼拳'], ['鋼の意思','朱雀のかまえ','[継承]状態異常耐性+5']],
  [require('../jobs/assassin.js'), ['[継承]器用+150','影斬り','死神の眼'], ['黒龍双咬斬','死神の爪','[継承]知力+40']],
  [require('../jobs/bishop.js'), ['[継承]知力+150','フラッシュヒール','再生の風'], ['修復の輝き','膨らむ魂の器','[継承]HP+40']],
  [require('../jobs/magicKnight.js'), ['[継承]HP+300','大地の守り','マジックスラスト'], ['鈍呪刺突','マジカルブレイド','[継承]四属性耐性+5']],
  [require('../jobs/guardian.js'), ['[継承]HP+300','大城壁の陣','パイルスラスト'], ['不動の大盾','盾を掲げよ！','[継承]防御効率+2']],
  [require('../jobs/warlock.js'), ['[継承]知力+150','ブレイクアームズ','ギガドレイン'], ['黒猫の呪い','粘つくスライム酸','[継承]HP+40','暗黒の儀式']],
  [require('../jobs/dragLancer.js'), ['[継承]HP+300','チャージブレイク','ドラゴンテイル'], ['ドラゴンランページ','パワーチャージ','[継承]攻撃力+40','朱雀のかまえ','貪竜の晩餐']],
  [require('../jobs/dragSaber.js'), ['[継承]器用+150','狂剣の舞','血の誓い'], ['バーサーク','キーンブレイド','[継承]攻撃力+40','狂戦士は五度死ぬ','セイブザバニシング']],
  [require('../jobs/dragBuster.js'), ['[継承]知力+150','ボルテクブラスト','狩猟の刻'], ['マギブレス・ゼロ','マグバーン','[継承]精神+40','インフェルノブレイズ','ロックンロード']]
]

for (const [job, released, unreleased] of rewards) {
  test(job.name + 'の3クエストの報酬を解放でき、東方武術指南と西方の秘伝の報酬は未収録', () => {
    for (const name of released) {
      const tree = new SkillTree(job)
      const node = tree.nodes.find(n => n.name === name)
      assert(node,name)
      assert.equal(tree.level(node),0)
      for (const step of tree.path(node)) {
        if (!tree.level(step)) assert(tree.change(step,1),step.name)
      }
      assert.equal(tree.status(node),'learned')
    }
    for (const name of unreleased) {
      assert(!job.nodes.some(n => n.name === name || n.finalName === name), name)
    }
  })
}
