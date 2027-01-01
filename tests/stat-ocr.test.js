const { test } = require('node:test')
const assert = require('node:assert/strict')
const { read } = require('../stat-ocr')
const SkillTree = require('../tree')
const thief = require('../jobs/thief')

// 画像ファイルの代わりに、数字だけの小さなビットマップで異なる値と配置を組み立てる。
const digits = [
  [56,254,198,387,387,387,387,387,387,198,254,60],
  [31,255,511,15,15,15,15,15,15,15,15,15],
  [124,254,455,3,7,14,28,56,96,192,511,511],
  [124,254,390,3,6,62,30,3,3,387,510,124],
  [12,28,28,52,100,68,196,390,511,255,4,4],
  [254,254,128,384,508,510,131,3,3,391,510,252],
  [60,254,192,384,444,510,455,387,387,199,254,124],
  [511,511,391,390,262,12,28,24,24,48,32,32],
  [124,254,130,387,198,254,254,387,387,387,254,124],
  [120,254,454,387,387,391,255,127,3,6,252,120],
  [224,224,225,241,497,443,411,287,286,14,6,6]
]
function screen(physical = '35~192', magic = '50~127') {
  const width = 1200, height = 960
  const data = new Uint8ClampedArray(width * height * 4)
  function number(right, top, text) {
    for (const ch of [...text].reverse()) {
      const w = ch === '~' ? 26 : ch === '1' ? 9 : 18, h = ch === '~' ? 8 : 24
      const glyph = digits[ch === '~' ? 10 : Number(ch)]
      right -= ch === '~' ? 30 : 22
      for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
        if (!(glyph[Math.floor(12*y/h)] & (256 >> Math.floor(9*x/w)))) continue
        const offset = ((top+(24-h)/2+y)*width + right + (ch === '~' ? 15 : 11) - Math.floor(w/2) + x)*4
        data.fill(255,offset,offset+4)
      }
    }
  }
  const upper = [['27986','11429'],['27836','5342'],['8756','297'],['654','799'],['824','897'],['621','2385'],['92','874']]
  const lower = [['928','157'],['932','65'],[physical,'78'],['879','54'],[magic,'23~98'],['106','87']]
  upper.forEach(([a,b],i) => {
    const y = 50 + i*54 + (i>3 ? 13 : 0)
    number(441,y,a)
    number(791,y,b)
  })
  lower.forEach(([a,b],i) => {
    number(551,545+i*54,a)
    number(1091,545+i*54,b)
  })
  return {width,height,data}
}

const stats = {attack:27836,magicAttack:8756,intellect:2385,attackSpeed:297,castSpeed:157,cooldownSpeed:106,
  physicalCrit:192,magicCrit:127}
const values = image => Object.fromEntries(Object.entries(read(image)).map(([key,r])=>[key,r.value]))

test('武具装備の8項目。速さと攻撃速度、CRI値とCRI倍率を区別し、範囲の最大値を取る', () => {
  assert.deepEqual(values(screen()),stats)
  assert.deepEqual(values(screen('30~179','30~114')),{...stats,physicalCrit:179,magicCrit:114})
})

test('倍率の区切りを判別できない場合は数字を連結しない。無関係な画像は空の結果', () => {
  const {physicalCrit, ...rest} = stats
  assert.deepEqual(values(screen('35192')),rest)
  assert.deepEqual(values({width:320,height:320,data:new Uint8ClampedArray(320*320*4)}),{})
})

test('一括反映は1操作。未読取の値とスキルを維持し、保存・復元・取り消しできる', () => {
  const t = new SkillTree(thief)
  assert(t.apply({levels:{feint:2},attackSpeed:155,damageStats:{physicalCrit:125,attack:4567}}))
  const before = t.snapshot(), count = t.history.length
  const {physicalCrit, ...partial} = stats
  assert(t.importStats(partial))
  assert.equal(t.damageStats.physicalCrit,125)
  assert.equal(t.damageStats.magicCrit,127)
  assert.equal(t.castSpeed,157)
  assert.equal(t.attackSpeed,297)
  assert.equal(t.dps().attackInterval,null)
  assert.equal(t.cooldownSpeed,106)
  assert.deepEqual(t.levels,before.levels)
  const saved = t.snapshot()
  assert(t.importStats(partial))
  assert.equal(t.history.length,count+1)
  t.undo()
  assert.deepEqual(t.snapshot(),before)
  assert(t.apply(saved))
  assert.deepEqual(t.snapshot(),saved)
  assert.equal(t.importStats({attack:100,castSpeed:0}),false)
  assert.equal(t.importStats({levels:{}}),false)
  assert.deepEqual(t.snapshot(),saved)
})

test('画像の攻撃速度は合計。武器の基礎を保ち、矛盾する場合は内訳の再入力を待つ', () => {
  const t = new SkillTree(thief)
  const before = {levels:{},baseAttackSpeed:239,rightAttackSpeed:119}
  assert(t.apply(before))
  assert(t.importStats({attackSpeed:358}))
  assert.deepEqual(t.snapshot(),before)
  assert(t.importStats({attackSpeed:458,castSpeed:114}))
  assert.equal(t.baseAttackSpeed,239)
  assert.equal(t.dps().attackSpeeds.rightAttackSpeed,219)
  assert.equal(t.dps().normalDps.toFixed(1),'122.2')
  assert(t.importStats({attackSpeed:200}))
  assert.equal(t.attackSpeed,200)
  assert.equal(t.dps().attackInterval,null)
  t.undo()
  assert.equal(t.dps().normalDps.toFixed(1),'122.2')
  t.undo()
  assert.deepEqual(t.snapshot(),before)
})
