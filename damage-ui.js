'use strict'

function damageButton(label) {
  return `<button class="stat-info" data-action="damage" aria-haspopup="dialog">${label} ${icon('right')}</button>`
}

function critRates() {
  const { physicalCrit, magicCrit } = tree.damageStats
  if (physicalCrit == null && magicCrit == null) return ''
  const rate = max => max == null ? '' :
    '期待倍率 ＋' + SkillTree.expectedCritBonusPercent(max).toLocaleString('ja-JP', { maximumFractionDigits:4 }) + '%'
  return `<span>${rate(physicalCrit)}</span><span>${rate(magicCrit)}</span>`
}

function damageFields() {
  const fields = Object.entries(SkillTree.damageLabels).map(([key, label]) => {
    const crit = key.endsWith('Crit')
    return `<label class="${crit ? 'crit-field' : ''}">${label}
      <input type="number" inputmode="${crit ? 'decimal' : 'numeric'}" aria-label="${label}"
        min="${crit ? '0.01' : '0'}" max="9007199254740991" step="${crit ? 'any' : '1'}"
        data-damage="${key}" value="${tree.damageStats[key] ?? ''}" placeholder="${crit ? '例 120' : '任意'}">
      ${crit ? '<span aria-hidden="true">%</span>' : ''}
    </label>`
  })
  return `<div class="damage-fields" role="group" aria-label="${tree.job.name}の攻撃ステータス">
    ${fields.join('')}
    <div class="crit-rates" aria-live="polite">${critRates()}</div>
    <small class="timing-error" role="status" hidden></small>
  </div>`
}

function bindDamageFields(container) {
  const fields = container.querySelector('.damage-fields')
  const warning = fields.querySelector('.timing-error')
  for (const input of fields.querySelectorAll('[data-damage]')) {
    const key = input.dataset.damage
    bindNumericInput(input, warning, () => tree.damageStats[key],
      (value, checkpoint) => tree.setDamageStat(key, value, checkpoint), () => {
        $('#undo').disabled = !tree.history.length
        if (key.endsWith('Crit')) fields.querySelector('.crit-rates').innerHTML = critRates()
        if (container === content) container.querySelector('.normal-damage').innerHTML = normalDamage()
        else container.querySelector('.damage-list').innerHTML = damageList()
      })
  }
}

const damageNumber = new Intl.NumberFormat('ja-JP', { maximumFractionDigits:0 })
function damageText(value) {
  return value == null ? '—' : damageNumber.format(value)
}

function normalDamage() {
  const { normal, critical } = tree.normalAttack()
  return `<span>${icon('sword')} 通常攻撃</span><b>${damageText(normal)}</b>
    <span>クリ時期待値</span><b>${damageText(critical)}</b>`
}

function damagePreview(detail) {
  const result = tree.damage(detail)
  if (!result) return ''
  if (result.unsupported) return '<p class="damage-note">自分の防御力を参照するため、与ダメージは未計算です。</p>'
  const { hits, missing } = result
  const row = (label, {normal, critical}, divisor = 1) => `<tr><th scope="row">${label}</th>
    <td>${damageText(normal / divisor)}</td><td>${damageText(critical == null ? null : critical / divisor)}</td></tr>`
  const follow = detail.followUp
  let parts = ''
  if (!missing && follow?.active) {
    const main = {power:detail.power - follow.power, magicPower:detail.magicPower, hits:hits - follow.hits}
    parts = row(`本体（${main.hits}撃）`, tree.damage(main)) + row(`追撃（${follow.hits}撃）`, tree.damage(follow))
  } else if (!missing && hits > 1) parts = row('1撃平均', result, hits)
  const values = missing ? `<p class="damage-note">${missing.join('・')}を入力すると計算できます。</p>` :
    `<table class="damage-table"><thead><tr><th>ダメージ</th><th>通常時</th><th>クリ時期待値</th></tr></thead>
      <tbody>${parts}${row(hits > 1 ? hits + '撃合計' : '1撃', result)}</tbody></table>`
  const poison = detail.poison && tree.damage(detail.poison)
  const note = poison ? `<p class="damage-note">毒は確率発動のため合計とDPSから除外しています。${poison.missing ?
    '' : `<br>毒${poison.hits}回分　通常 ${damageText(poison.normal)} ／ クリ時期待値 ${damageText(poison.critical)}`}</p>` : ''
  return `<section class="damage-preview">${heading('与ダメージ', damageButton('ステータス設定'))}${values}${note}</section>`
}

// 継続攻撃やDPSに不採用の技も、1回あたりのダメージを比較できるようにする。
function damageList() {
  function row(name, subtitle, result, current = false) {
    const { normal, critical, missing, unsupported } = result
    const note = unsupported ? '自分の防御力を参照' : missing ? missing.join('・') + 'を入力' : ''
    const cells = note ? `<td colspan="2"><small>${note}</small></td>` :
      `<td>${damageText(normal)}</td><td>${damageText(critical)}</td>`
    return `<tr${current ? ' class="current"' : ''}><th scope="row">${name}<small>${subtitle}</small></th>${cells}</tr>`
  }
  function skill(node, level, current = false) {
    const d = tree.details(node, level)
    const result = tree.damage(d)
    if (!result) return ''
    const origin = current ? 'プレビュー　' : node.source ? '継承　' : ''
    const hits = result.hits > 1 ? '・' + result.hits + '撃' : ''
    const extra = d.followUp?.active ? '（追撃込み）' : ''
    const poison = d.poison ? row(d.name + 'の毒', 'Lv.' + level + '・発動時のみ・' + d.poison.hits + '回', tree.damage(d.poison), current) : ''
    return row(d.name + extra, origin + 'Lv.' + level + hits, result, current) + poison
  }
  const rows = [row('通常攻撃', '威力100', tree.normalAttack())]
  if (selected) rows.unshift(skill(selected, preview, true))
  for (const node of [...tree.nodes, ...tree.equipped]) {
    const level = tree.level(node)
    if (!level || (selected === node && preview === level)) continue
    const item = skill(node, level)
    if (item) rows.push(item)
  }
  for (const n of CostumeSkills.skills) {
    if (!n.power || !tree.costumes.includes(n.id)) continue
    const note = n.delayed ? '・継続込み' : n.maxHits ? '・最大5撃' : ''
    rows.push(row(n.name, 'オシャレ・' + n.type + note, tree.damage(tree.details(n, 1))))
  }
  return `<table class="damage-table"><thead><tr><th>1回の合計</th><th>通常時</th><th>クリ時期待値</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table>
    ${rows.length === 1 ? '<p class="damage-note">攻撃スキルを解放すると、ここに追加されます。</p>' : ''}`
}

function damageGuide() {
  return `<p>強化後の最終値を入力してください。クリ倍率は範囲の最大値を入力します。空欄の場合はクリ時期待値を「—」で表示します。</p>
    <p>クリ時期待値は、全段がクリティカルになった場合の平均ダメージの目安です。発生率は含みません。通常ダメージに（30% ＋ MAXクリ倍率）÷ 2 の分を上乗せします。MAXが150%なら期待倍率は＋90%で、通常の1,000ダメージが1,900になります。</p>
    <p>物理 ＝ 攻撃力 × 威力 ÷ 1,000<br>
    魔法 ＝［（知力 ＋ 250）× 5 ＋（魔法攻撃力 ＋ 250）］×（威力 ÷ 100）÷ ${SkillTree.magicDivisor}</p>
    <p>${SkillTree.magicDivisor}は実測に合わせた補正値です。複合攻撃は物理と魔法にそれぞれの上乗せ分を加えて合算します。継続ダメージは魔法として全回分を数えます。</p>
    <p>隠密や火事場の追撃は条件をオンにした場合に加算します。影斬りの毒は発動時の全回分を別に表示します。敵の防御力・耐性や敵の残りHPによる追加分は含みません。左上の参考DPSは威力を基準に計算し、その補正を与ダメージに重ねて掛けません。</p>`
}

function showDamage() {
  showDialog('与ダメージ', `${damageFields()}
    <p class="damage-note">強化後の値を入力してください。クリ時期待値は、通常ダメージに30%とMAXの中間の割合を上乗せした値です。</p>
    <div class="damage-list" aria-live="polite">${damageList()}</div>
    <details class="timing-guide"><summary>計算方法と対象範囲 ${icon('down')}</summary>${damageGuide()}</details>`, 'damage-dialog')
  bindDamageFields(modal)
  modal.addEventListener('close', () => {
    const scroll = content.querySelector('.detail-scroll, .overview-body').scrollTop
    render()
    content.querySelector('.detail-scroll, .overview-body').scrollTop = scroll
    content.querySelector('[data-action="damage"]')?.focus({preventScroll:true})
  }, {once:true})
}
