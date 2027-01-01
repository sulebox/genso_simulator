'use strict'
const $ = selector => document.querySelector(selector)
const stateNames = { learned: '解放済み', available: '解放可能', locked: '未解放' }
const icons = {
  photo: '<rect x="2" y="3" width="20" height="18" rx="3"/><circle cx="8" cy="9" r="2"/><path d="m3 18 5-5 3 3 5-6 6 7"/>',
  inherit: '<path d="m9 15 6-6M8 10l-3 3a4.25 4.25 0 0 0 6 6l3-3M16 14l3-3a4.25 4.25 0 0 0-6-6l-3 3"/>',
  undo: '<path d="M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2"/>',
  reset: '<path d="M3 4v6h6M3 10a9 9 0 1 1 1.8 8"/>',
  save: '<path d="M5 21V4a1.5 1.5 0 0 1 1.5-1.5h11A1.5 1.5 0 0 1 19 4v17l-7-4.5L5 21Z"/>',
  help: '<circle cx="12" cy="12" r="9.4"/><path d="M9 9a3 3 0 1 1 4 2.83c-.7.3-1 .72-1 1.67M12 16.7v.2"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  lock: '<rect width="16" height="12" x="4" y="10" rx="2" fill="currentColor" stroke="none"/><path stroke-width="2.7" d="M7 11V7a5 5 0 0 1 10 0v4"/><path stroke="var(--paper)" stroke-width="2.5" d="M12 15v2"/>',
  info: '<circle cx="12" cy="12" r="9.4"/><path d="M12 11v6m0-10v.2" stroke-width="2.3"/>',
  minus: '<path d="M5 12h14"/>', plus: '<path d="M5 12h14M12 5v14"/>',
  fit: '<path d="M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5"/><circle cx="12" cy="12" r="3.2"/>',
  right: '<path d="m9 5 7 7-7 7"/>', left: '<path d="m15 5-7 7 7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>', up: '<path d="m5 15 7-7 7 7"/>',
  list: '<path d="M12 6v15m0-15Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2ZM5 9l4 .5M5 13l4 .5m6-4 4-.5m-4 4.5 4-.5"/>',
  check: '<path d="m5 12 4 4L20 5"/>',
  sword: '<path d="m8 13 9-10 4-1-1 5-10 9M5 11l8 8M3 21l5-5M2 18l4 4"/>',
  shield: '<path d="M12 2Q6 5 3 5V11Q3 18 12 22 21 18 21 11V5Q18 5 12 2ZM12 6V18"/>',
  guard: '<path d="m12 2 9 4v6q-1 6-9 10-8-4-9-10V6Z M8 11l3 3 5-6"/>',
  wing: '<path d="M2 20 11 8q2-3 11-5l-3 6-8 3m8-3-3 5-9 2m8-2-5 5-6-1"/>',
  jewel: '<path d="M2 9 7 4h10l5 5-10 12ZM2 9h20M8 9l4-5 4 5-4 12Z"/>',
  heart: '<path d="M12 21 3.5 12A5.7 5.7 0 0 1 12 4.5 5.7 5.7 0 0 1 20.5 12ZM8.5 11h7M12 7.5v7"/>',
  spirit: '<path d="M12 2C10 8 4 9 4 14a8 8 0 0 0 16 0C20 9 14 8 12 2Zm0 7-1 4-3 1 3 1 1 4 1-4 3-1-3-1Z"/>',
  mind: '<path d="M8 16c0-3-4-4-4-8a8 7 0 1 1 16 0c0 4-4 5-4 8ZM9 19h6m-5 3h4m-2-7V9m-3 1 3 2 3-2"/>',
  mana: '<path d="M7 3h10m-8 0v6a7 7 0 1 0 6 0V3M6 14c4-3 8 3 12 0"/>',
  cast: '<path d="m2 19 10-10 3 3L5 22Zm13-8 2-5M17 2v7m-4-4h8M5 3v5M2.5 5.5h5M19 14v7m-3.5-3.5h7"/>',
  star: '<path stroke-width="2.4" d="M12 1 11 23M2 12l20-1M5 5l14 14M5 19 19 4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  drop: '<path d="M5 14c0-4 5-9 7-12 2 3 7 8 7 12a7 7 0 1 1-14 0Zm4 0q0 3 3 3"/>'
}
function icon(name) {
  return `<svg class="icon icon-${name}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
}
document.querySelectorAll('[data-icon]').forEach(el => { el.outerHTML = icon(el.dataset.icon) })

function art(n, job = tree.job) {
  const x = n.icon % 4, y = Math.floor(n.icon / 4)
  return `<span class="art" aria-hidden="true"><img src="${n.atlas || job.atlas}" alt="" draggable="false" decoding="sync" style="left:-${x * 100}%;top:-${y * 100}%"></span>`
}
function heading(text, extra = '') {
  return `<h3>${icon('star')}${text}<i></i>${extra}</h3>`
}

const jobs = [thief, fighter, wizard, cleric, monk, assassin, bishop, magicKnight, guardian, warlock, dragLancer, dragSaber, dragBuster]
const inheritance = new Inheritance(jobs)
const trees = inheritance.trees
for (const job of jobs) new SkillTree(job, inheritance)
let returnTo = null
let tree = trees.get(jobs[0].id)
let selected = null, preview = 1
const panel = $('#panel'), content = $('#content'), modal = $('#modal')
const lowHpLabel = $('#hpSetting').textContent.trim()
const mapView = createMap($('#viewport'), select, change)
const compact = mapView.compact
const nameOf = n => n.finalName && tree.level(n) === n.max ? n.finalName : n.name
let noticeTimer

function notify(message) {
  clearTimeout(noticeTimer)
  $('#notice').textContent = message
  $('#notice').classList.add('show')
  noticeTimer = setTimeout(() => $('#notice').classList.remove('show'), 2300)
}

function jobButtons(withNames) {
  return jobGroups.map(group => {
    const buttons = group.jobs.map(([id, name]) => {
      const enabled = trees.has(id)
      const title = name + (enabled ? '' : '（準備中）')
      const current = tree.job.id === id
      return `<button type="button" data-job="${id}" aria-label="${title}" aria-pressed="${current}" ${enabled ? '' : 'disabled'}>
        ${jobMark(id)}${withNames ? name + (current ? icon('check') : '') : `<span class="job-tip">${title}</span>`}
      </button>`
    }).join('')
    return `<div class="job-group" role="group" aria-label="${group.name}">${withNames ? heading(group.name) : ''}${buttons}</div>`
  }).join('')
}

$('#jobBar').innerHTML = jobButtons(false)
$('#jobBar').onclick = e => {
  const button = e.target.closest('[data-job]')
  if (button && !button.disabled && button.dataset.job !== tree.job.id) useJob(button.dataset.job)
}
function useJob(id, origin = null, keepBase = false) {
  const lastBase = tree.base
  tree = trees.get(id)
  returnTo = origin
  // 未操作なら直前の基本職の系統を引き継ぐ。編集中の職業の系統は変えない。
  if (!keepBase && !tree.history.length && !tree.hasBuild && inheritance.paths(id).includes(lastBase)) tree.base = lastBase
  $('#notice').classList.remove('show')
  $('#jobBar').querySelectorAll('[data-job]').forEach(el => el.setAttribute('aria-pressed', el.dataset.job === id))
  $('#hpSetting').hidden = !tree.job.hpCondition
  $('#hitSetting').hidden = !tree.job.hitCondition
  document.querySelector('main').dataset.currentJob = id
  $('#mobileClass').innerHTML = `<img src="${tree.job.portrait}" alt="">${tree.job.name}`
  mapView.build(tree)
  mapView.home(true)
  select(null)
}

function mobileSheet(show) {
  const opened = show && compact.matches
  if (opened) $('#notice').classList.remove('show')
  $('#shade').hidden = !opened
  panel.classList.toggle('open', opened)
  panel.inert = compact.matches && !opened
  $('#field').inert = opened
  $('.header').inert = opened
  $('.mobile-bar').inert = opened
}
function select(id) {
  const node = tree.byId.get(id)
  selected = node && node !== tree.job.root ? node : null
  preview = selected ? tree.level(selected) || 1 : 1
  mobileSheet(!!id)
  if (node) mapView.reveal(node)
  render()
}
compact.addEventListener('change', () => mobileSheet(!!selected))
$('#shade').onclick = () => select(null)
$('#mobileOverview').onclick = () => select(tree.job.root.id)
$('#mobileInherit').onclick = openInheritance
$('#mobileCostume').onclick = showCostumes
$('#lowHp').onchange = e => {
  if (tree.setLowHp(e.target.checked)) render()
}

$('#maxHits').onchange = e => {
  if (tree.setMaxHits(e.target.checked)) render()
}

function stealthSwitch(node, level, compact = false) {
  if (!SkillTree.supportsStealth(node, level)) return ''
  const name = level === node.max && node.finalName || node.name
  const checked = tree.stealthSkills.includes(node.id)
  return `<label class="condition-setting skill-stealth">
    <input type="checkbox" role="switch" data-stealth="${node.id}" aria-label="${name}を隠密で使用" ${checked ? 'checked' : ''}>
    ${compact ? '隠密' : '隠密で使用'}</label>`
}

// 詳細・DPS内訳・継承のどこで変更しても同じ職業のスキル設定を使う。
function bindStealthSwitches(container, redraw) {
  for (const input of container.querySelectorAll('input[data-stealth]')) {
    input.onchange = () => {
      const id = input.dataset.stealth
      if (!tree.setSkillStealth(id, input.checked)) return
      refreshPanels(redraw)
      container.querySelector(`[data-stealth="${id}"]`)?.focus({preventScroll:true})
    }
  }
}

function unlockHint(plan) {
  const counts = new Map()
  for (const n of plan.via) counts.set(n.name, (counts.get(n.name) || 0) + 1)
  const names = Array.from(counts, ([name, count]) => count > 1 ? name + '×' + count : name)
  return names.join('・') + 'も自動解放（計' + plan.cost + ' SP）'
}

// ツリーと詳細で、操作できる条件と読み上げる内容をそろえる。
function levelButtons() {
  return `<button type="button" data-action="raise">${icon('up')}</button>
    <button type="button" data-action="lower">${icon('down')}</button>`
}
function updateLevelButtons(group, n, plan) {
  const [up, down] = group.children
  const lv = tree.level(n), label = nameOf(n)
  group.setAttribute('aria-label', label + (n.stat ? '' : ' Lv.' + lv))
  up.disabled = !plan
  down.disabled = !lv
  const raise = !lv ? (plan ? '解放' : '前提スキルが必要') : lv === n.max ? '最大レベル' : 'Lv.' + (lv + 1) + 'に上げる'
  const lower = lv > 1 ? 'Lv.' + (lv - 1) + 'に下げる'
    : lv && !tree.canLower(n) ? '先のマスも含めて解除' : '解放を解除'
  up.title = label + ' ｜ ' + (plan?.via.length ? unlockHint(plan) : raise)
  down.title = label + ' ｜ ' + lower
  up.setAttribute('aria-label', up.title)
  down.setAttribute('aria-label', down.title)
}

function castSummary({ bestCast, instants, skills, sharedCast, fallback }) {
  if (fallback) return fallback.name + (instants.length ? `＋無詠唱${instants.length}種` : 'を使用')
  if (sharedCast) return '共有　' + sharedCast.name + (instants.length ? `＋<span class="timing">無詠唱</span>${instants.length}種` : '')
  if (tree.job.dragon) {
    if (!skills.length) return '攻撃スキル未解放'
    if (bestCast) return bestCast.name + (instants.length ? `＋<span class="timing">${tree.waitForCast ? '合間に' : '無詠唱'}</span>${instants.length}種` : 'を連発')
  }
  if (!bestCast && !instants.length && tree.job.id === 'warlock' && skills.length) return '詠唱あり・参考値のみ'
  const shortName = row => row.name.replace(/^破戒 /,'')
  const spell = bestCast && `${shortName(bestCast)} Lv.${bestCast.level}`
  if (!instants.length) return spell ? '連発　' + spell : '対象の攻撃魔法なし'
  if (!spell) return instants.length === 1 ? '詠唱なし　' + shortName(instants[0]) : `詠唱なし　${instants.length}種`
  const timing = tree.waitForCast ? '合間に' : '無詠唱'
  return `${spell}＋<span class="timing">${timing}</span>${instants.length}種`
}

const attackSource = '<a href="https://note.com/genso_uni/n/n9b7bc70c6233" title="うにうにさん「攻撃間隔の計算方法」" target="_blank" rel="noopener noreferrer">うにうにさんのnote</a>'
const attackGuide = `<p>ゲームの「攻撃速度」を入力するか、スクショから読み込みます。ベースの右手武器とオシャレ右手を選び、攻速が付いた左手装備があれば追加します。武器がない場合は「なし」を選べます。</p>
  <p>基礎 ＝ 右手武器 ＋ 左手装備 ＋ オシャレ右手<br>
  右手攻撃速度 ＝ ステータスの攻撃速度 − 基礎<br>
  「右手」には追加効果やギルドスキル、バトンなどの上昇分が含まれます。</p>
  <p>候補は<a href="https://market.genso.game/ja/marketplace/equipments" target="_blank" rel="noopener noreferrer">公式マーケット</a>で固有値を確認した装備です。オシャレは同じレアリティでも数値が異なるため、代表値を使います。例外や店売り品は選択欄の横に固有値を直接入力してください。旧保存の基礎は右手武器の手入力欄に表示します。</p>
  <p>攻撃間隔（秒）＝（5 − 基礎 ÷ 100）÷（1 ＋ 右手 ÷ 100）<br>
  例えばマーダートラップ239、グリーダーロック9、オシャレSR30なら基礎は278。攻撃速度358から引くと右手は80で、攻撃間隔は約1.233秒です。</p>
  <p>攻撃速度の計算式は${attackSource}より。記事の検証対象は片手職のシーフとファイターです。他の職業では参考値としてお使いください。</p>
  <p>威力100に物理攻撃とクリティカルの補正を掛け、攻撃間隔で割って通常攻撃のDPSを加算します。詠唱中も通常攻撃が続く想定です。「速さ」とは別の値で、ラッシュなどの上昇分は自動加算しません。</p>
  <p>内訳が分からない間は通常攻撃を除いて計算します。合計0は5秒に1発です。「×」で攻撃速度をすべて消せます。</p>`

function gearField(slot, label, name) {
  const options = slot === 'costume'
    ? Object.keys(AttackGear.costume).map(r => `<option value="${r}">${r}</option>`).join('')
    : ['LR','SR','R'].map(rarity => {
      const items = AttackGear[slot].filter(w => w.rarity === rarity && AttackGear.matches(w, tree.job.id))
      if (!items.length) return ''
      return `<optgroup label="${rarity}">${items.map(w => `<option value="${w.id}">${w.name}</option>`).join('')}</optgroup>`
    }).join('')
  return `<div class="gear-slot gear-${slot}">
    <span>${label}${slot === 'costume' ? '<small hidden>目安</small>' : ''}</span>
    <select data-gear="${slot}" aria-label="${name}">
      <option value="none">なし</option><option value="manual">手入力</option>${options}
    </select>
    <input data-gear-speed="${slot}" type="number" inputmode="numeric" min="0" max="499" step="1"
      aria-label="${name}の固有値" title="${slot === 'costume' ? 'レアリティごとの目安です。' : ''}装備の固有値を直接入力できます" placeholder="入力">
  </div>`
}

// 詳細ステータスに表示される最終値。能力マスの詠唱速度を重ねて足さない。
function timingFields(inDialog = false) {
  const field = (label, key, min, name = label) => {
    const id = inDialog ? 'dps' + key[0].toUpperCase() + key.slice(1) : key
    const optional = SkillTree.attackKeys.includes(key)
    const calculated = key === 'baseAttackSpeed' || key === 'rightAttackSpeed'
    return `<label for="${id}">${label}<input type="number" inputmode="numeric" step="1" min="${min}"
      max="9007199254740991" ${optional ? '' : 'required'} id="${id}" data-speed="${key}" aria-label="${name}"
      ${calculated ? 'readonly' : ''} value="${tree[key] ?? ''}" placeholder="${calculated ? '―' : optional ? '任意' : '100'}"></label>`
  }
  return `<div class="timing-fields" role="group" aria-label="${tree.job.name}の速度設定">
    ${field('詠唱速度','castSpeed',51)}
    ${field('クールダウン速度','cooldownSpeed',1)}
    ${inDialog ? '<button type="button" class="timing-reset" title="詠唱速度とクールダウン速度を100に戻す" aria-label="詠唱速度とクールダウン速度を100に戻す">' + icon('reset') + '等倍</button>' :
      '<button type="button" data-action="dps" aria-label="速度設定とDPSの内訳" title="速度設定とDPSの内訳">' + icon('info') + '</button>'}
    <div class="attack-gear" role="group" aria-label="基礎攻撃速度の内訳">
      ${gearField('weapon','右手','ベース右手武器')}
      ${gearField('left','左手','左手装備')}
      ${gearField('costume','オシャレ右手','オシャレ右手')}
    </div>
    <div class="attack-timing">
      ${field('攻撃速度','attackSpeed',0,'攻撃速度（合計）')} ＝
      ${field('基礎','baseAttackSpeed',0,'基礎攻撃速度')} ＋
      ${field('右手','rightAttackSpeed',0,'右手攻撃速度')}
    </div>
    <div class="attack-feedback">
      <small><span class="credit-subject">攻速の</span><span>計算式</span> ${attackSource}</small>
      <output class="attack-result" aria-live="polite"></output>
      <button type="button" class="attack-clear" aria-label="攻撃速度を空欄にして通常攻撃を外す" title="通常攻撃を外す" hidden>${icon('close')}</button>
    </div>
    <small class="timing-error" role="status" hidden></small>
  </div>`
}

function updateAttackResult(container, report) {
  const result = container.querySelector('.attack-result')
  if (!result) return
  const {attackInterval, normalDps, attackSpeeds} = report
  const gear = tree.attackEquipment
  for (const select of container.querySelectorAll('[data-gear]')) {
    const slot = select.dataset.gear
    const choice = gear[slot]
    select.value = typeof choice === 'string' ? choice : 'manual'
    if (slot === 'weapon') select.querySelector('[value=manual]').textContent = choice === null ? '選択・手入力' : '手入力'
    if (slot === 'costume') select.parentElement.querySelector('small').hidden = !Object.hasOwn(AttackGear.costume, choice)
    select.title = select.selectedOptions[0].textContent
    const input = select.nextElementSibling
    if (document.activeElement !== input) input.value = AttackGear.speed(slot, choice) ?? ''
  }
  for (const input of container.querySelectorAll('.attack-timing input')) {
    const key = input.dataset.speed
    if (input.readOnly || document.activeElement !== input) input.value = attackSpeeds[key] ?? ''
    input.title = input.getAttribute('aria-label') + (input.readOnly ? '（自動計算）' : '')
  }
  const empty = !tree.attackGear && SkillTree.attackKeys.every(key => tree[key] === null)
  container.querySelector('.attack-clear').hidden = empty
  const {attackSpeed:total, baseAttackSpeed:base} = attackSpeeds
  const conflict = base >= 500 || (total !== null && base > total)
  result.classList.toggle('conflict', conflict)
  if (attackInterval === null) {
    if (conflict) result.textContent = base >= 500 ? '基礎は500未満にしてください' : '基礎が攻撃速度を超えています'
    else if (empty) result.textContent = '装備と攻撃速度を入力'
    else if (base === null && gear.weapon === null) result.textContent = '右手武器を選択・入力'
    else if (base === null) result.textContent = '装備の固有値を入力'
    else result.textContent = '攻撃速度を入力'
    return
  }
  result.innerHTML = `<span>約${seconds(attackInterval)}秒</span><b>+${normalDps.toFixed(1)} DPS</b>`
}

function attackSummary({attackSpeeds, attackInterval, skillTotal, normalDps, baseDps, normalFactor, costume}) {
  if (attackInterval === null) return ''
  const value = n => n.toFixed(1)
  const sign = value(Number(value(skillTotal)) + Number(value(normalDps))) === value(baseDps) ? '＝' : '≒'
  return `<section class="attack-summary" aria-label="通常攻撃を含むDPSの内訳">
    <div><span>スキル<b>${value(skillTotal)}</b></span>＋<span>通常攻撃<b>${value(normalDps)}</b></span>${sign}
      <span>${costume.rows.length ? 'オシャレ前' : tree.job.name + 'DPS'}<b>${value(baseDps)}</b></span></div>
    <small>攻撃間隔　(5 − ${attackSpeeds.baseAttackSpeed}/100) ÷ (1 ＋ ${attackSpeeds.rightAttackSpeed}/100) ≈ ${seconds(attackInterval)}秒<br>
      威力100${normalFactor === 1 ? '' : ' × 物理補正' + Number(normalFactor.toFixed(4))} ÷ 約${seconds(attackInterval)}秒</small>
  </section>`
}

function timingSummary() {
  const percent = ratio => Number((ratio * 100).toFixed(2)) + '%'
  return `詠唱時間 <b>${percent(50 / (tree.castSpeed - 50))}</b>　再使用時間 <b>${percent(100 / tree.cooldownSpeed)}</b>（仮）`
}

function refreshTimings(inDialog) {
  if (!inDialog) {
    const report = tree.dps()
    renderMetrics(report)
    updateAttackResult(content, report)
    return
  }
  refreshPanels(redrawDps)
}

function redrawDps() {
  if (modal.classList.contains('linked-dps')) showLinkedDps(tree.dps())
  else showDps()
}

function refreshPanels(redraw) {
  const body = () => content.querySelector('.detail-scroll, .overview-body')
  const scroll = body()?.scrollTop
  const dialogScroll = $('#dialogBody').scrollTop
  render()
  if (scroll && body()) body().scrollTop = scroll
  if (redraw) {
    redraw()
    $('#dialogBody').scrollTop = dialogScroll
  }
}

// 速度・ダメージとも、フォーカス中の変更を「元に戻す」1回にまとめる。
function bindNumericInput(input, warning, read, write, refresh, validate) {
  let checkpoint = null
  input.onfocus = () => {
    checkpoint = null
    input.select()
  }
  input.oninput = () => {
    const value = input.value === '' ? null : input.valueAsNumber
    const error = input.validity.valid && validate?.(value)
    const invalid = !input.validity.valid || !!error
    warning.hidden = !invalid
    input.setAttribute('aria-invalid', String(invalid))
    if (invalid) {
      const label = input.getAttribute('aria-label') || input.labels[0].textContent
      const range = input.hasAttribute('data-gear-speed') ? input.min + '〜' + input.max : input.min + '以上'
      warning.textContent = error || label + 'は' + range + 'の' + (input.step === 'any' ? '数値' : '整数') + 'で入力してください。'
      return
    }
    if (!write(value, checkpoint)) return
    checkpoint = checkpoint && tree.history.at(-1) !== checkpoint ? null : tree.history.at(-1)
    refresh()
  }
  input.onblur = () => {
    input.value = read() ?? ''
    input.removeAttribute('aria-invalid')
    warning.hidden = true
    checkpoint = null
  }
  input.onkeydown = e => {
    if (e.key === 'Enter') input.blur()
  }
}

function bindTimings(container, inDialog = false) {
  const fields = container.querySelector('.timing-fields')
  if (!fields) return
  const warning = fields.querySelector('.timing-error')
  for (const select of fields.querySelectorAll('[data-gear]')) {
    const slot = select.dataset.gear
    const input = select.nextElementSibling
    select.onchange = () => {
      const manual = select.value === 'manual'
      if (tree.setAttackGear(slot, manual ? null : select.value)) refreshTimings(inDialog)
      if (manual) input.focus({preventScroll:true})
    }
    bindNumericInput(input, warning, () => AttackGear.speed(slot, tree.attackEquipment[slot]),
      (value, checkpoint) => tree.setAttackGear(slot, value, checkpoint), () => refreshTimings(inDialog))
  }
  for (const input of fields.querySelectorAll('[data-speed]:not([readonly])')) {
    const key = input.dataset.speed
    const attack = SkillTree.attackKeys.includes(key)
    const read = () => attack ? SkillTree.attackSpeeds(tree)[key] : tree[key]
    const write = (value, checkpoint) => attack
      ? tree.setAttackSpeed(value, checkpoint, key)
      : tree.setSpeeds(key === 'castSpeed' ? value : tree.castSpeed,
          key === 'cooldownSpeed' ? value : tree.cooldownSpeed, checkpoint)
    bindNumericInput(input, warning, read, write, () => refreshTimings(inDialog),
      attack ? value => SkillTree.attackSpeedError(tree.attackPlan(key, value)) : null)
  }
  fields.querySelector('.attack-clear').onclick = () => {
    const input = fields.querySelector('[data-speed="attackSpeed"]')
    if (tree.clearAttackSpeeds()) refreshTimings(inDialog)
    input.focus({preventScroll:true})
  }
  if (inDialog) fields.querySelector('.timing-reset').onclick = () => {
    if (tree.setSpeeds(100,100)) refreshTimings(true)
  }
}

// 入力中は同じ要素を保ち、内訳の表とツリーだけを更新する。
function updateTimingPanel(report) {
  const panel = $('#timingPanel')
  panel.hidden = !report
  if (!report) return
  if (panel.dataset.job !== tree.job.id) {
    panel.dataset.job = tree.job.id
    panel.innerHTML = timingFields(true) + `<details class="timing-guide">
      <summary><span></span>${icon('down')}</summary>
      <p>ゲームの詳細ステータスの値を入力します。能力上昇の詠唱速度は別に加算しません。</p>
      <p>詠唱時間 ＝ 基本詠唱時間 × 50 ÷（詠唱速度 − 50）<br>
      再使用時間 ＝ 基本再使用時間 × 100 ÷ クールダウン速度（仮の計算式）</p>
      ${attackGuide}
    </details>`
    bindTimings(panel, true)
  }
  if (!modal.open) {
    panel.querySelector('details').open = false
    panel.scrollTop = 0
  }
  panel.querySelector('summary span').innerHTML = timingSummary()
  panel.querySelector('.timing-fields').setAttribute('aria-label',tree.job.name + 'の速度設定')
  updateAttackResult(panel, report)
  for (const input of panel.querySelectorAll('.timing-fields > label input')) {
    if (document.activeElement !== input) input.value = tree[input.dataset.speed] ?? ''
  }
}

function seconds(value) {
  return value > 0 && value < .001 ? String(Number(value.toPrecision(2))) : String(Number(value.toFixed(3)))
}
function timeFact(label, value, basic, symbol = '') {
  const original = value !== basic ? `<small>基本 ${seconds(basic)}秒</small>` : ''
  return `<div><dt>${symbol}${label}${original}</dt><dd>${value ? seconds(value)+' 秒' : 'なし'}</dd></div>`
}

function renderMetrics(report) {
  const { spent } = tree
  $('#lowHp').checked = tree.lowHp
  $('#maxHits').checked = tree.maxHits
  $('#mobileInherit').innerHTML = inheritLabel(true)
  $('#mobileCostume').innerHTML = icon('jewel') + 'オシャレ' + (tree.costumes.length ? '<b>' + tree.costumes.length + '</b>' : '')
  $('#spent').textContent = spent
  $('#skillMetric').textContent = tree.job.name + 'DPS'
  $('#skillDps').textContent = report.combinedDps.toFixed(1)
  const repeatSkill = $('#repeatSkill')
  repeatSkill.hidden = tree.job.dpsMode !== 'bestCast' && !tree.job.optionalCasts
  repeatSkill.innerHTML = tree.job.optionalCasts && !report.instants ? (tree.includeCasts ? '詠唱ありも使用' : '詠唱なしのみ') :
    repeatSkill.hidden ? '' : castSummary(report)
  $('#points').setAttribute('aria-label', `使用 ${spent} SP、${$('#skillMetric').textContent} ${report.combinedDps.toFixed(1)}。${repeatSkill.textContent}　速度設定・参考DPSの内訳を表示`)
  $('#undo').disabled = !tree.history.length
  $('#reset').disabled = !tree.hasBuild
}

function render(focusAction) {
  const report = tree.dps()
  renderMetrics(report)
  mapView.update(selected)
  content.className = selected ? 'detail' : 'overview'
  content.innerHTML = selected ? detail(report) : overview()
  if (selected) {
    updateLevelButtons(content.querySelector('.level-controls'), selected, tree.raisePlan(selected))
    bindStealthSwitches(content)
  } else {
    bindTimings(content)
    bindDamageFields(content)
    updateAttackResult(content, report)
  }
  if (focusAction) content.querySelector(focusAction)?.focus({preventScroll:true})
}

function skillRow(n) {
  const lv = tree.level(n), state = tree.status(n)
  const plan = state === 'available' ? tree.raisePlan(n) : null
  const note = plan?.via.length ? unlockHint(plan) : n.stat && !n.inherited ? nameOf(tree.byId.get(n.parent)) + 'の先' : ''
  const branch = note ? `<small class="branch">${note}</small>` : ''
  return `<button class="skill-row ${state}" data-id="${n.id}">
    <span class="skill-art">${art(n)}${tree.shareable(n) ? `<span role="img" aria-label="継承可">${icon('inherit')}</span>` : ''}</span>
    <span>${nameOf(n)}${branch}</span>
    <small>${lv ? (n.max > 1 ? 'Lv.'+lv : '解放済み') : stateNames[state]}</small>
    ${icon('right')}</button>`
}
const statIcon = {腕力:'sword',攻撃力:'sword',防御力:'shield',ガード値:'guard',速さ:'wing',器用:'jewel',知力:'mind',最大MP:'mana',詠唱速度:'cast',最大HP:'heart',精神:'spirit'}
const signed = value => value < 0 ? '−' + Math.abs(value) : '+' + value
function statNames({flat, percent}) {
  return [...new Set([...tree.job.stats, ...Object.keys(flat || {}), ...Object.keys(percent || {})])]
}
function amounts({flat,percent}, keys) {
  return keys.map(key => {
    const fixed = flat?.[key], rate = percent?.[key]
    if (!fixed && !rate) return ''
    return `<span>${key}${fixed ? ' ' + signed(fixed) : ''}${rate ? ' ' + signed(rate) + '%' : ''}</span>`
  }).join('')
}

function statSummary() {
  const bonus = tree.bonuses()
  const {flat, percent} = bonus
  const stats = tree.job.stats.slice(0,3).map(key => `<div data-stat="${key}">
      <span>${icon(statIcon[key])}${key}</span><b>+${flat[key] || 0}</b>
      ${percent[key] ? `<small> ${signed(percent[key])}%</small>` : ''}</div>`).join('')
  const switchLabel = tree.stanceChoices().length > 1 ? (tree.job.stanceLabel || 'かまえ') + '切替' : ''
  let extra = amounts(bonus, tree.job.summaryStats || tree.job.stats.slice(3, tree.job.id === 'cleric' ? undefined : 7))
  if (tree.job.id === 'wizard') {
    if (flat.物理耐性) extra += '<span>物理耐性 ' + signed(flat.物理耐性) + '</span>'
    if (flat.火耐性) extra += '<span>火・水・風耐性 各' + signed(flat.火耐性) + '</span>'
  }
  const inherited = selected ? `<button data-action="inherit" class="inherit-small" aria-haspopup="dialog">${inheritLabel(true)}</button>` : ''
  return `<section class="bonus">
    ${heading('能力上昇', `${inherited}<button class="stat-info" data-action="stat-info" aria-label="${switchLabel ? switchLabel + '・' : ''}能力上昇の内訳">${switchLabel || '強化込み'} ${icon('info')}</button>`)}
    <div class="stats">${stats}</div>
    ${extra ? `<div class="extra-stats">${extra}</div>` : ''}
  </section>`
}

function showStatEffects() {
  const rows = tree.statEffects().map(effect => {
    const {node, level, duration} = effect
    return `<section>${art(node)}<div><b>${nameOf(node)}${node.stat ? '' : ' Lv.'+level}</b>
      <small>${node.source ? node.sourceName + (node.inherited ? 'から自動継承・' : 'から継承・') : ''}${node.estimated ? '常時・仮値' : duration || '常時'}</small><p>${amounts(effect,statNames(effect))}${effect.note || ''}</p></div></section>`
  }).join('')
  const total = tree.bonuses()
  const totals = amounts(total, statNames(total))
  const choices = tree.stanceChoices()
  const picker = choices.length > 1 ? `<div class="stance-picker" role="group" aria-label="有効な${tree.job.stanceLabel || 'かまえ'}">
    ${choices.map(n => `<button class="outlined" data-stance="${n.id}" aria-pressed="${tree.stance === n.id}">${nameOf(n)} Lv.${tree.level(n)}</button>`).join('')}
  </div>` : ''
  const note = tree.job.exclusiveAtMax ? `<p>${tree.job.id === 'dragBuster' ? 'グランド・ウィンド・ミスティックの属性盾' : 'ドラグレイジとドラグスタンス'}はLv.5を含めて1つだけ有効です。${tree.stance ? '現在は「' + nameOf(tree.byId.get(tree.stance)) + '」を反映しています。' : ''}</p>` :
    tree.stances.length ? '<p>Lv.1〜4のかまえは1つを選んで適用します。Lv.5はすべて併用します。</p>' : ''
  showDialog('能力上昇の内訳', `<p>取得した強化魔法を自分にかけた状態を想定し、固定値と割合を別々に合計しています。${hpNote()}</p>
    ${note}${picker}
    ${totals ? `<div class="total-stats">${totals}</div>` : ''}
    <div class="stat-effects">${rows || '<p>能力を上げるスキルは未取得です。</p>'}</div>`)
  for (const button of modal.querySelectorAll('[data-stance]')) {
    button.onclick = () => {
      const id = button.dataset.stance
      if (!tree.setStance(id)) return
      render()
      showStatEffects()
      modal.querySelector(`[data-stance="${id}"]`).focus({preventScroll:true})
    }
  }
}

function hpNote() {
  return tree.job.hpCondition ? `現在の想定は${tree.lowHp ? lowHpLabel : 'HP50%以上'}です。` : ''
}

function overview() {
  const { job } = tree
  return `<div class="hero">
    <button data-action="close" class="sheet-x" aria-label="閉じる">${icon('close')}</button>
    <div class="illustration" aria-hidden="true">
      <img src="${job.portrait}" alt="" draggable="false">
      ${icon('star')}${icon('star')}${icon('star')}
    </div>
    <div class="hero-titles">
      <h2>${job.name}</h2><span>${job.english}</span>
      <button class="job-select" data-action="jobs">職業変更 ${icon('down')}</button>
    </div>
  </div>
    <div class="overview-body">
      ${timingFields()}
      <section class="damage-section">
        ${heading('与ダメージ', damageButton('スキル別に見る'))}
        <button class="stat-import" data-action="screenshot" aria-haspopup="dialog">${icon('photo')} スクショから読み込む</button>
        ${damageFields()}
        <output class="normal-damage" aria-live="polite">${normalDamage()}</output>
      </section>
      ${statSummary()}
      <div class="panel-actions">
        <button class="outlined book" data-action="list">${icon('list')} スキル一覧</button>
        <button class="outlined book inherit-open" data-action="inherit" aria-haspopup="dialog" title="継承スキル">${inheritLabel(true)}</button>
        <button class="outlined book costume-open" data-action="costume" aria-haspopup="dialog" title="オシャレスキル（SR・LR）">${icon('jewel')} オシャレ <b>${tree.costumes.length || ''}</b></button>
      </div>
    </div>`
}

function detail(report) {
  const n = selected, lv = tree.level(n), state = tree.status(n)
  const currentName = nameOf(n)
  const d = tree.details(n, preview)
  const isPassive = d.type === 'パッシブ'
  const plan = tree.raisePlan(n)
  let tip = ''
  if (state === 'locked') {
    const needed = tree.path(n).filter(step => !tree.level(step))
    const parent = tree.byId.get(n.parent)
    tip = `<button class="link prerequisite" data-id="${parent.id}">前提　${nameOf(parent)} ${icon('right')}</button>
      <p class="need">ここまでの解放にあと ${needed.length} SP</p>`
  } else if (plan?.via.length) {
    tip = `<p class="need">▲ で${unlockHint(plan)}</p>`
  }
  if (plan && (n.power || n.dpsBonus || n.modifiesDps)) {
    const next = tree.dpsForBuild(plan)
    const diff = next.combinedDps - report.combinedDps
    if (diff) tip += `<p class="need forecast">Lv.${lv + 1} の${tree.job.name}DPS　<b>${next.combinedDps.toFixed(1)}</b>
      <span class="${diff > 0 ? 'gain' : 'loss'}">(${diff > 0 ? '+' : ''}${diff.toFixed(1)})</span></p>`
    const instant = next.instants?.find(row => row.node === n)
    if (instant && !report.instants?.some(row => row.node === n)) {
      const change = report.bestCast?.node === n && next.bestCast ? '連発は' + next.bestCast.name + 'に変更。' : ''
      tip += `<p class="need">${change}詠唱なしで${seconds(instant.useInterval)}秒ごとに使います。</p>`
    } else if (report.bestCast?.node === n && next.bestCast?.node !== n) {
      tip += `<p class="need">${next.bestCast ? '連発は' + next.bestCast.name + 'に切り替わります。' : '連発の対象から外れます。'}</p>`
    }
  }
  const tabs = n.max > 1 ? `<div class="level-preview"><p>レベル別の効果</p>
    <div class="tabs" role="group" aria-label="レベル別の効果を表示">
    ${Array.from({length:n.max},(_,i) => `<button data-preview="${i+1}" aria-pressed="${preview === i+1}" class="${lv === i+1?'current':''}">Lv.${i+1}</button>`).join('')}</div></div>` : ''
  const instant = report.instants?.find(row => row.node === n && row.level === preview)
  const delayedUse = instant && instant.useInterval > instant.interval
  let castLabel = ''
  if (tree.job.dpsMode === 'bestCast' && d.power) {
    if (d.instant) castLabel = instant && !delayedUse ? '詠唱なしで加算中' : '詠唱なし'
    else if (d.repeatable) castLabel = report.bestCast?.node === n && lv === preview ? '連発に採用中' : '連発可能'
    else castLabel = '参考値'
  }
  if (tree.job.optionalCasts && d.power) {
    if (d.cast) castLabel = tree.includeCasts && !report.instants ? '詠唱込み' : '参考値'
    else castLabel = '詠唱なし'
  }
  if (tree.job.id === 'guardian' && d.power) castLabel = d.defenseBased ? '防御力参照' : '攻撃力参照'
  if (n.sharedGun && d.power && preview < n.max) {
    castLabel = report.sharedGun?.node === n && lv === preview ? '共有枠で採用中' : '共有枠の候補'
  }
  const basicDps = d.power && d.baseInterval ? (d.power / d.baseInterval).toFixed(1) : null
  const skillDps = SkillTree.perSecond(d, report.factor, report.magicFactor, report.defenseFactor).toFixed(1)
  let hitNote = typeof n.dpsNote === 'function' ? n.dpsNote(preview - 1) : n.dpsNote || ''
  if (tree.job.optionalCasts && d.power && d.cast) hitNote = report.instants ? '継承スキルの詠唱を優先中' : tree.includeCasts ? '詠唱ありも使用中' : 'DPS内訳で詠唱ありも選べます'
  if (n.modifiesDps && n.id === 'mastery' && preview === 5) {
    hitNote = tree.critSpeed ? '速さ' + tree.critSpeed + 'で試算' : 'DPS内訳で速さを設定'
  }
  if (n.extra?.[preview - 1]) {
    hitNote = tree.maxHits ? '最大ヒットを反映中' : n.stealthHits ? '最少ヒットで計算中' : '追加ヒットを除いて計算中'
  }
  const stealth = stealthSwitch(n, preview)
  if (d.followUp && !stealth) {
    hitNote = d.followUp.active ? `火事場の追撃 ＋${d.followUp.power}（合計威力${d.power}）` : 'HP50%以上・追撃なし'
  }
  let stealthNote = ''
  if (stealth && d.followUp) {
    const hits = n.stealthHits && n.extra ? (tree.maxHits ? '最大' : '最少') + d.hits + '撃' : ''
    const bonus = d.followUp.active ? `追撃＋${d.followUp.power}` : '通常時'
    stealthNote = `<button class="dps-bonus" data-action="dps">${hits} ${bonus}　威力${d.power} ${icon('info')}</button>`
    hitNote = ''
  }
  const sharedNote = n.sharedGun && preview < n.max ? '使用すると他の魔導銃スキルも再使用待ちになります。' : ''
  const stanceNote = n.stance && tree.job.exclusiveAtMax
    ? (tree.job.id === 'dragBuster' ? '属性盾3種のうち1つだけ使えます。' : 'レイジとスタンスはどちらか1つを適用します。')
    : n.stance ? (preview === n.max ? '他のかまえと併用できます。' : 'Lv.1〜4のかまえで有効になるのは1つです。') : ''
  const facts = isPassive ? `<div class="activation">${icon('star')} 常時発動</div>` :
    `<dl class="facts">${d.power ? `<div><dt>${icon('sword')} 威力${d.hits>1 ? `（${d.hits}撃合計）` : ''}</dt><dd>${d.power}</dd></div>
       ${d.followUp?.active ? `<div><dt>本体 ＋ 追撃</dt><dd>${d.power - d.followUp.power} ＋ ${d.followUp.power}</dd></div>` : ''}
       ${(tree.job.optionalCasts || n.lowHpBonusHits) && d.hits > 1 ? `<div><dt>1撃の威力 × 回数</dt><dd>${d.power / d.hits} × ${d.hits}</dd></div>` : ''}
       ${d.magicPower && d.power > d.magicPower ? `<div><dt>物理 / 魔法</dt><dd>${d.power - d.magicPower} / ${n.magicHits > 1 ? `${d.magicPower / n.magicHits} × ${n.magicHits}` : d.magicPower}</dd></div>` : ''}
       ${d.defensePower ? `<div><dt>攻撃力 / 防御力参照</dt><dd>${d.power-d.defensePower} / ${d.defensePower}</dd></div>` : ''}
       ${d.defenseBased && tree.job.dragon ? '<div><dt>参照する能力</dt><dd>防御力</dd></div>' : ''}
       <div><dt>単体DPS${castLabel ? '<small>' + castLabel + '</small>' : ''}${skillDps !== basicDps ? `<small>基礎 ${basicDps}</small>` : ''}</dt>
       <dd>${skillDps}</dd></div>` : ''}
    ${delayedUse ? `<div><dt>加算DPS<small>詠唱の合間・${seconds(instant.useInterval)}秒ごと</small></dt>
      <dd>+${instant.contribution.toFixed(1)}</dd></div>` : ''}
    ${d.threat ? `<div><dt>挑発値</dt><dd>${d.threat}</dd></div>` : ''}
    ${d.counterPower ? `<div><dt>反撃1回の追加威力</dt><dd>+${d.counterPower}</dd></div>` : ''}
    ${d.recovery ? `<div><dt>${icon('heart')} 回復</dt><dd>${d.recovery}${d.recoveryTicks > 1 ? ' × ' + d.recoveryTicks + '回' : ''}</dd></div>` : ''}
    ${d.extraRecovery ? `<div><dt>隠密時の追加HP回復</dt><dd>与ダメージの${d.extraRecovery}%</dd></div>` : ''}
    ${d.delayed ? `<div><dt>効果終了までの合計威力</dt><dd>${d.delayed}</dd></div>` : ''}
    ${d.poison ? `<div><dt>毒の威力<small>土属性魔法・${d.poison.seconds}秒ごと</small></dt>
      <dd>${d.poison.perHit} × ${d.poison.hits} ＝ ${d.poison.power}</dd></div>` : ''}
    ${d.hpCost ? `<div><dt>${icon('heart')} 消費HP<small>エレナイR参考値</small></dt><dd>${d.hpCost}</dd></div>` :
      `<div><dt>${icon('drop')} 消費MP</dt><dd>${d.mp}</dd></div>`}
    ${timeFact('再使用', d.cooldown, d.baseCooldown, icon('clock') + ' ')}
    ${timeFact('詠唱', d.cast, d.baseCast)}
    ${d.strength ? `<div><dt>解除への強度</dt><dd>${d.strength}</dd></div>` : ''}</dl>`
  return `<div class="detail-head">
    <button class="back" data-action="back" aria-label="${tree.job.name}の職業情報に戻る">${icon('left')}<span>${tree.job.name}</span></button>
    <button class="mobile-sp" data-action="dps" aria-label="参考DPSの内訳を表示">
      <span>${tree.spent} SP</span><span>${tree.job.name}DPS ${report.combinedDps.toFixed(1)} ${icon('info')}</span>
    </button>
    <span class="badge ${state}">${state === 'locked' ? icon('lock') : ''}${stateNames[state]}</span>
    <button class="sheet-x" data-action="close" aria-label="閉じる">${icon('close')}</button>
  </div>
  <div class="detail-scroll">
    <div class="skill-heading">
      ${art(n)}<div><h2>${currentName}</h2>
      <span>${n.max > 1 ? `Lv. <b>${lv}</b> / ${n.max}` : n.inherited ? '自動継承パッシブ' : 'パッシブ'}${tree.shareable(n) ? `<small class="transfer-mark">${icon('inherit')}選択継承 Lv.1</small>` : ''}</span></div>
      <div class="level-controls" role="group">${levelButtons()}</div>
    </div>
    ${tabs}
    <section class="preview">
      ${heading(d.name, `<small>${d.type}</small>`)}
      <p class="effect">${d.effect}${stanceNote}${sharedNote}</p>
      ${stealth ? `<div class="stealth-row">${stealth}${stealthNote}</div>` : ''}
      ${n.dpsBonus && preview === (n.dpsLevel || n.max) ? `<button class="dps-bonus" data-action="dps">${n.dpsRequiresLowHp ? lowHpLabel + 'で' : ''}DPS補正 +${n.dpsBonus * 100}% ${icon('info')}</button>` : ''}
      ${hitNote ? `<button class="dps-bonus" data-action="dps">${hitNote} ${icon('info')}</button>` : ''}
      ${damagePreview(d)}
      ${facts}
      ${n.finalName ? `<button class="evolution" data-preview="${preview === n.max ? 1 : n.max}">${icon('star')}${preview === n.max ? 'Lv.1　'+n.name : 'Lv.5　'+n.finalName}${icon('right')}</button>` : ''}
    </section>
  </div>
  <footer class="detail-summary">${tip}${statSummary()}</footer>`
}

function change(node, delta) {
  if (delta < 0 && tree.level(node) === 1 && !tree.canLower(node)) {
    const branch = tree.learnedBranch(node)
    const refund = branch.reduce((sum, n) => sum + tree.level(n), 0)
    confirmAction('分岐を解除', `「${nameOf(node)}」とその先の${branch.length - 1}マスを解除すると、${refund} SP戻ります。`,
      () => {
        modal.close()
        tree.removeBranch(node)
        afterChange(node, -1)
      }, 'まとめて解除')
    return
  }
  const plan = delta === 1 ? tree.raisePlan(node) : null
  if (tree.change(node, delta)) {
    afterChange(node, delta)
    if (plan?.via.length) notify(unlockHint(plan))
  }
}

function afterChange(node, delta) {
  const lv = tree.level(node)
  // 初回の解放から詳細を切り替える。連続で押せるよう、マップの移動やスマホのシート表示は行わない。
  selected = node
  preview = lv || 1
  render()
  if (lv && delta > 0) {
    const circle = document.querySelector(`[data-node="${node.id}"] .circle`)
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      circle.animate([{transform:'scale(1)'}, {transform:'scale(1.1)', filter:'brightness(1.55)'}, {transform:'scale(1)'}], {duration:270})
    }
  }
}

content.onclick = e => {
  const btn = e.target.closest('button')
  if (!btn) return
  const { id, action, preview: level } = btn.dataset
  if (id) return select(id)
  if (action === 'raise' || action === 'lower') {
    const scroll = $('.detail-scroll').scrollTop
    change(selected, action === 'raise' ? 1 : -1)
    if (!btn.isConnected) {
      $('.detail-scroll').scrollTop = scroll
      content.querySelector(`[data-action="${action}"]`).focus({preventScroll:true})
    }
    return
  }
  if (level) {
    preview = Number(level)
    const scroll = $('.detail-scroll').scrollTop
    render(`.tabs [data-preview="${level}"]`)
    $('.detail-scroll').scrollTop = scroll
    return
  }
  if (action === 'damage') showDamage()
  if (action === 'screenshot') showStatImport()
  if (action === 'stat-info') showStatEffects()
  if (action === 'back') select(tree.job.root.id)
  if (action === 'close') select(null)
  if (action === 'jobs') showJobs()
  if (action === 'list') showList()
  if (action === 'inherit') openInheritance()
  if (action === 'costume') showCostumes()
  if (action === 'dps') showDps()
}

function showDialog(title, body, className = '') {
  modal.className = className
  $('#modalTitle').textContent = title
  const report = modal.classList.contains('dps-dialog') ? tree.dps() : null
  updateTimingPanel(report)
  $('#dialogBody').innerHTML = (report ? costumeSummary(report) + attackSummary(report) : '') + body
  if (report) bindStealthSwitches(modal, redrawDps)
  const costumeButton = modal.querySelector('[data-costume-open]')
  if (costumeButton) costumeButton.onclick = showCostumes
  $('#dialogBody').scrollTop = 0
  if (!modal.open) modal.showModal()
}
function confirmAction(title, message, action, label, cancel = () => modal.close()) {
  showDialog(title, `<p>${message}</p><div class="dialog-actions"><button class="outlined" id="cancel">キャンセル</button>
    <button class="primary" id="confirm">${label}</button></div>`)
  $('#confirm').onclick = action
  $('#cancel').onclick = cancel
}
modal.addEventListener('click', e => {
  if (e.target.closest('[data-close]')) return modal.close()
  if (e.target === modal) {
    const r = modal.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close()
    return
  }
  const row = e.target.closest('[data-id]')
  if (row) {
    modal.close()
    select(row.dataset.id)
  }
})
function showJobs() {
  showDialog('職業変更', `<div class="job-list">${jobButtons(true)}</div>
    <p class="jobs-note">振り分けと保存データは職業ごとに保持されます。</p>`, 'job-dialog')
  modal.querySelectorAll('[data-job]:enabled').forEach(b => b.onclick = () => {
    modal.close()
    if (tree.job.id !== b.dataset.job) useJob(b.dataset.job)
  })
}
function showList() {
  showDialog('スキル一覧', `<input id="query" type="search" aria-label="スキル名で検索" placeholder="スキル名・Lv.5の名前で検索">
    <div class="tabs filters"></div><div class="rows" id="allSkills"></div>`, 'skill-list')
  let filter = 'all'
  const filters = { all: 'すべて', available:'解放可能', learned:'解放済み', locked:'未解放' }
  const normalize = str => str.normalize('NFKC').replace(/\s/g,'').toLowerCase()
  function updateList() {
    const query = normalize($('#query').value)
    const nodes = tree.nodes.filter(n => (filter === 'all' || filter === tree.status(n)) &&
      normalize(n.name + (n.finalName || '')).includes(query))
    $('#allSkills').innerHTML = nodes.map(skillRow).join('') || '<p>該当するスキルはありません。</p>'
    $('#allSkills').scrollTop = 0
    modal.querySelectorAll('[data-filter]').forEach(el => el.setAttribute('aria-pressed',el.dataset.filter === filter))
  }
  $('.filters').innerHTML = Object.entries(filters).map(([id,text])=>`<button data-filter="${id}">${text}</button>`).join('')
  $('.filters').onclick = e => {
    if (!e.target.dataset.filter) return
    filter = e.target.dataset.filter
    updateList()
  }
  $('#query').oninput = updateList
  updateList()
}

function undo() {
  if (!tree.history.length) return
  tree.undo()
  preview = selected && tree.level(selected) || 1
  render()
  notify('1つ前の状態に戻しました')
}
$('#undo').onclick = undo
$('#reset').onclick = () => confirmAction('振り分けをリセット',
  `使用した ${tree.spent} SP をすべて戻します。${tree.stealthSkills.length ? '隠密の指定も解除します。' : ''}${tree.equipped.length ? 'セットした継承スキルも外します。' : ''}${tree.costumes.length ? 'オシャレの選択も解除します。' : ''}保存済みの構成は残ります。`, () => {
    tree.reset()
    modal.close()
    select(null)
    mapView.home(true)
    notify('スキルをリセットしました')
  }, 'リセット')

function cloakSetting() {
  const cloak = tree.byId.get('cloak')
  if (tree.job.id !== 'warlock' || !tree.levels.cloak) return ''
  return nameOf(cloak) + ' ' + stealthSwitch(cloak, tree.levels.cloak)
}

function showCastDps(report) {
  const {skills, bestCast, instants, sharedCast} = report
  const {dragon, id} = tree.job
  const isBuster = id === 'dragBuster'
  const isWarlock = tree.job.id === 'warlock'
  const bonus = report.modifiers.magic
  const castNote = isBuster
    ? 'Lv.1〜4の魔導銃は再使用待ちを共有すると仮定し、DPSが最も高い1種を採用します。エレメントブラスター連発時は、合間に撃てる詠唱なしの銃から選びます。Lv.5は個別に計算します。割合ダメージ、敵の耐性低下や詠唱速度の固定値は含めません。'
    : id === 'dragLancer'
    ? '砕地衝は防御力、巨槍大嵐は攻撃力と防御力を1撃ずつ参照します。選択中の強化の効果中として、攻撃力・防御力・魔法威力の変化率を各攻撃に反映します。腕力などの固定値は含めません。'
    : isWarlock
    ? 'メガドレインはLv.5の「生命枯渇」で連発できます。サンダーブレイクとそのLv.5「双雷爆」は詠唱なしで加算します。'
    : tree.job.id === 'bishop'
      ? 'ホーリーアローはLv.5で詠唱なしの「破戒 ブラッドアロー」に変わり、連発する魔法と併用できます。回復・蘇生・強化にかかる時間や知力の固定値は含めません。'
      : '知力・詠唱速度の固定値は能力上昇に表示します。割合ダメージ、毒、凍結の効果はDPSに含めません。'
  const repeatable = skills.filter(r => r.repeatable).sort((a,b) => b.value - a.value)
  const others = skills.filter(r => !r.repeatable && r !== sharedCast && !instants.includes(r))
  function table(rows, timeLabel) {
    return `<table><thead><tr><th>${dragon ? 'スキル' : '魔法'}</th><th>威力</th><th>${timeLabel}</th><th>DPS</th></tr></thead>
      <tbody>${rows.map(r => {
        let label = r === bestCast ? '　採用' : r.sharedGun ? '　共有' : ''
        if (r.instant && r.useInterval > r.interval) label += '　再使用' + seconds(r.interval) + '秒'
        return `<tr${r === bestCast || r === sharedCast ? ' class="best-cast"' : ''}>
          <th scope="row">${art(r.node)}${r.name}<small>Lv.${r.level}${label}</small>${followUpNote(r)}</th>
          <td>${r.power}</td><td>${seconds(r.useInterval ?? r.interval)}秒</td><td>${(r.contribution ?? r.value).toFixed(1)}</td></tr>`
      }).join('')}</tbody></table>`
  }
  function summary({skillTotal, instantTotal}) {
    const cast = (bestCast?.value ?? sharedCast?.value ?? 0).toFixed(1)
    const instant = instantTotal.toFixed(1)
    const total = skillTotal.toFixed(1)
    const sign = (Number(cast) + Number(instant)).toFixed(1) === total ? '＝' : '≒'
    return `<span>${sharedCast ? '共有枠' : '連発'}<b>${cast}</b></span>＋
      <span>詠唱なし<b>${instant}</b></span>${sign}
      <span>スキルDPS<strong>${total}</strong></span>`
  }
  function instantList(rows) {
    const timing = bestCast && tree.waitForCast
      ? `再使用待ちが終わったら、${bestCast.name}（詠唱${seconds(bestCast.interval)}秒）の詠唱が切れたところで使います。`
      : '各スキルを再使用できるたびに使います。'
    return `<p>${timing}</p>${table(rows, '間隔')}`
  }
  const timingSwitch = bestCast && instants.length
    ? `<label class="condition-setting"><input id="waitForCast" type="checkbox" role="switch" ${tree.waitForCast ? 'checked' : ''}>詠唱の終了を待つ</label>`
    : ''
  const secondary = tree.nodes.filter(n => n.delayed && tree.level(n)).map(n => {
    const level = tree.level(n), d = SkillTree.details(n, level)
    if (n.id === 'poison' && level === 5) return d.name + '　現在HPの1% × 3回'
    if (d.delayed) return d.name + '　合計威力 ' + d.delayed
    return ''
  }).filter(Boolean)
  showDialog(tree.job.name + 'DPSの内訳', `<section>
    <div class="cast-sum" aria-live="polite" aria-atomic="true">${summary(report)}</div>
    ${isWarlock ? `<p>魔法威力 +${bonus}%　${cloakSetting()}</p>` : ''}
    ${id === 'dragLancer' && tree.stance ? `<p>${nameOf(tree.byId.get(tree.stance))}　攻撃力 ${signed(report.modifiers.physical)}%　防御力 ${signed(report.modifiers.defense)}%　魔法威力 ${signed(bonus)}%</p>` : ''}
    ${dragon && !skills.length ? '<p>攻撃スキルを解放すると、ここにDPSの内訳が表示されます。</p>' : ''}
    ${sharedCast ? heading('魔導銃の共有枠', '<small>詠唱＋再使用</small>') + table([sharedCast], '周期') : ''}
    ${!bestCast && !instants.length && !isWarlock && !dragon ? '<p>再使用待ちのない詠唱魔法や、詠唱なしの攻撃魔法を解放するとDPSが表示されます。</p>' : ''}
    ${bestCast ? heading(dragon ? '連発するスキル' : '連発する魔法', '<small>DPSが最も高い1つ</small>') + table(repeatable, '詠唱') : ''}
    ${instants.length ? heading('詠唱なし', timingSwitch) + `<div id="instantList">${instantList(instants)}</div>` : ''}
    ${others.length ? heading(isBuster ? '不採用の魔導銃' : '詠唱と再使用待ちあり', '<small>参考値</small>') +
      table(others, '周期') + '<p>この表のスキルは合計に含めません。周期は詠唱時間と再使用待ちの合計です。</p>' : ''}
    </section>
    <div class="dps-notes">
      ${heading(tree.job.hitCondition ? (tree.maxHits ? '最大ヒットで計算中' : '追加ヒットなしで計算中') : dragon ? '攻撃スキルの計算方法' : '攻撃魔法の計算方法')}
      <p>敵1体への威力を、連発するスキルは速度補正後の詠唱時間、詠唱なしのスキルは使用間隔で割ります。詠唱なしの発動による硬直は含めず、表示時に小数第1位に丸めます。</p>
      <p>${castNote}</p>
      ${isWarlock ? '<p>死神の衣の「隠密で使用」をオンにすると魔法威力が上がります。表の威力は補正前の値です。回復量、能力の固定値、敵への弱体化、氷や毒の継続・終了時ダメージは加算しません。</p>' : ''}
      ${secondary.length ? heading(isWarlock ? '氷・毒の合計威力（補正前）' : '毒・凍結の効果') + secondary.map(line => '<p>' + line + '</p>').join('') : ''}
    </div>`, dragon ? 'dps-dialog wizard-dps dragon-dps' : isWarlock ? 'dps-dialog wizard-dps warlock-dps' : 'dps-dialog wizard-dps')
  if (timingSwitch) $('#waitForCast').onchange = e => {
    tree.setWaitForCast(e.target.checked)
    render()
    const scroll = $('#dialogBody').scrollTop
    showCastDps(tree.dps())
    $('#dialogBody').scrollTop = scroll
    $('#waitForCast').focus({preventScroll:true})
  }
}

function showMagicKnightDps({skills, skillTotal, instantTotal, castTotal}) {
  const wave = tree.details(tree.byId.get('wave'), 1)
  const instant = instantTotal.toFixed(1)
  const cast = (tree.includeCasts ? castTotal : 0).toFixed(1)
  const total = skillTotal.toFixed(1)
  const sign = (Number(instant) + Number(cast)).toFixed(1) === total ? '＝' : '≒'
  function table(rows, timeLabel) {
    if (!rows.length) return '<p>該当するスキルは未取得です。</p>'
    return `<table><thead><tr><th>スキル</th><th>物理</th><th>魔法</th><th>${timeLabel}</th><th>DPS</th></tr></thead>
      <tbody>${rows.map(r => `<tr>
        <th scope="row">${art(r.node)}${r.name} <small>Lv.${r.level}${r.hits > 1 ? '　' + r.power / r.hits + ' × ' + r.hits + '回' : ''}</small></th>
        <td>${r.power - r.magicPower || '—'}</td><td>${r.magicPower || '—'}</td><td>${seconds(r.interval)}秒</td><td>${r.value.toFixed(1)}</td></tr>`).join('')}</tbody></table>`
  }
  const toggle = `<label class="condition-setting"><input id="includeCasts" type="checkbox" role="switch" ${tree.includeCasts ? 'checked' : ''}>詠唱ありも使う</label>`
  showDialog('マジックナイトDPSの内訳', `<section>
    <div class="cast-sum" aria-live="polite"><span>詠唱なし<b>${instant}</b></span>＋
      <span>詠唱あり<b>${cast}</b></span>${sign}
      <span>スキルDPS<strong>${total}</strong></span></div>
    ${heading('詠唱なし')}
    ${table(skills.filter(r => r.instant),'再使用')}
    ${heading(tree.includeCasts ? '詠唱あり' : '詠唱あり（参考）',toggle)}
    ${table(skills.filter(r => !r.instant),'周期')}
    </section>
    <div class="dps-notes">
      <p>詠唱なしの攻撃は、物理と魔法の合計威力を再使用時間で割ります。双穴突貫衝は物理341の2ヒットです。</p>
      <p>詠唱ありも使うときは、マジックウェイブとマジックサージを時間をずらして使い、全ヒットの威力を${seconds(wave.interval)}秒（詠唱${seconds(wave.cast)}秒＋再使用${seconds(wave.cooldown)}秒）で割って加えます。</p>
      <p>敵1体分の威力を使い、合計してから小数第1位に丸めます。敵の耐性低下、能力の固定値、支援に使う時間や発動の遅れは含めません。</p>
    </div>`, 'dps-dialog magic-knight-dps')
  $('#includeCasts').onchange = e => {
    tree.setIncludeCasts(e.target.checked)
    render()
    const scroll = $('#dialogBody').scrollTop
    showMagicKnightDps(tree.dps())
    $('#dialogBody').scrollTop = scroll
    $('#includeCasts').focus({preventScroll:true})
  }
}

// クレリックとドラグセイバーの即時発動の複合攻撃。表示する威力は補正前の全段合計。
function showSplitDps({skills, skillTotal, modifiers}) {
  const saber = tree.job.id === 'dragSaber'
  const empty = saber ? '「剣の舞」「サンダーカット」「フレイムカット」から攻撃を解放できます。' :
    '中央の下にある「エンゼルフロウ」を解放すると、攻撃スキルのDPSが表示されます。'
  const rows = skills.map(r => `<tr>
    <th scope="row">${art(r.node)}${r.name} <small>Lv.${r.level}</small>${followUpNote(r)}</th>
    <td>${r.power - r.magicPower || '—'}</td><td>${r.magicPower || '—'}</td>
    <td>${seconds(r.interval)}秒</td><td>${r.value.toFixed(1)}</td></tr>`).join('')
  showDialog(tree.job.name + 'DPSの内訳', `<section>
    ${saber ? `<p>${hpNote()}　攻撃力 ${signed(modifiers.physical)}%　魔法威力 ${signed(modifiers.magic)}%</p>` : ''}
    ${heading('解放した攻撃スキル', `<strong>${skillTotal.toFixed(1)}</strong>`)}
    ${rows ? `<table><thead><tr><th>スキル</th><th>物理</th><th>魔法</th><th>再使用</th><th>DPS</th></tr></thead>
      <tbody>${rows}</tbody></table>` : `<p>${empty}</p>`}
    </section>
    <div class="dps-notes">
      ${saber ? `<p>表は1回の発動で当たる全ヒット分の威力です。物理と魔法にそれぞれ強化中の倍率を掛け、再使用時間で割ります。</p>
      <p>${lowHpLabel}では、活死剣舞が4撃、死地参刃舞が6撃、無我・狂剣舞踏が8撃になります。追撃1発は本体1発と同威力で試算します。ドラゴンブラッドは物理分、Lv.5のドラゴンスピリットは魔法分に適用します。自傷や固定値は含めません。</p>` : `<p>攻撃3種はすべて詠唱なしです。敵1体への物理と魔法の威力を足し、各スキルの再使用時間で割って合計します。</p>
      <p>エンゼルブラストは威力130の3ヒット、正義の暴打は物理のみで計算します。</p>
      <p>回復や支援に使う時間、能力の固定値は計算に含めていません。</p>`}
    </div>`, saber ? 'dps-dialog cleric-dps dragon-dps' : 'dps-dialog cleric-dps')
}

function showMonkDps({skills, skillTotal}) {
  const rows = skills.map(r => `<tr>
    <th scope="row">${art(r.node)}${r.name} <small>Lv.${r.level}</small>${followUpNote(r)}</th>
    <td>${r.power / r.hits} × ${r.hits}</td>
    <td>${seconds(r.interval)}秒</td><td>${r.value.toFixed(1)}</td></tr>`).join('')
  showDialog('モンクDPSの内訳', `<section>
    ${heading('解放した攻撃スキル', `<strong>${skillTotal.toFixed(1)}</strong>`)}
    ${rows ? `<table><thead><tr><th>スキル</th><th>威力 × 回数</th><th>再使用</th><th>DPS</th></tr></thead>
      <tbody>${rows}</tbody></table>` : '<p>中央の右にある「鉄拳」を解放すると、攻撃スキルのDPSが表示されます。</p>'}
    </section>
    <div class="dps-notes">
      ${heading(tree.maxHits ? '最大ヒット' : '最少ヒット')}
      <p>各スキルの威力にヒット数を掛け、再使用時間で割って合計します。聖魔群狼拳は「最大ヒット」で回数を切り替えられます。Lv.1の威力は1撃100と仮定しています。</p>
      <p>隠密をオンにした技にだけ追撃を加えます。猛虎砲は1撃、魔狼千牙拳は2〜4撃で、1撃の威力は本体と同じと仮定します。幽隔の効果時間や再使用待ちは考慮していません。</p>
      <p>玄武の反撃、能力の固定値、回復や強化に使う時間は計算から除いています。</p>
    </div>`, 'dps-dialog monk-dps')
}

function followUpNote(row) {
  const toggle = stealthSwitch(row.node, row.level, true)
  if (row.node.stealthDrain && tree.stealthSkills.includes(row.node.id)) {
    return toggle + `<small>追加HP回復　与ダメージの${row.node.stealthDrain}%</small>`
  }
  const note = row.followUp?.active ? `<small class="follow-up">本体${row.power - row.followUp.power} ＋ <span>追撃${row.followUp.power}</span></small>` : ''
  return toggle + note
}

function assassinEyeNote({eye, mastery, critical}) {
  const level = tree.levels.eye
  if (!level) return ''
  const d = tree.details(tree.byId.get('eye'), level)
  const bonus = eye ? `効果中のクリ倍率＋50%を「0.5 ÷ 2 × 0.5」で換算し、物理・魔法のDPSに＋${eye * 100}%を加えます。` : ''
  const total = eye && mastery ? `皆殺しの誓いと合わせた補正は＋${Number((critical * 100).toFixed(2))}%です。` : ''
  return `${heading(d.name, `<small>Lv.${level}</small>`)}
    <p>${d.effect}</p><p>クリ値は発生率に換算していません。${bonus}${total}</p>`
}

function showAssassinDps({skills, skillTotal, modifiers}) {
  const {physical, magic, mastery, eye} = modifiers
  const rows = skills.map(r => `<tr>
    <th scope="row">${art(r.node)}${r.name} <small>Lv.${r.level}</small>${followUpNote(r)}</th>
    <td>${r.power - r.magicPower || '—'}</td><td>${r.magicPower || '—'}</td>
    <td>${seconds(r.interval)}秒</td><td>${r.value.toFixed(1)}</td></tr>`).join('')
  const bonus = [
    physical && '攻撃力 +' + physical + '%',
    magic && '魔法威力 +' + magic + '%',
    mastery && '皆殺しの誓いでDPS +' + Number((mastery * 100).toFixed(2)) + '%',
    eye && '死神の殺意でDPS +' + eye * 100 + '%'
  ].filter(Boolean).join('　')
  const venom = tree.levels.venom
  const delayed = venom && SkillTree.details(tree.byId.get('venom'),venom).delayed
  showDialog('アサシンDPSの内訳', `<section>
    ${heading('解放した攻撃スキル', `<strong>${skillTotal.toFixed(1)}</strong>`)}
    ${rows ? `<table><thead><tr><th>スキル</th><th>物理</th><th>魔法</th><th>再使用</th><th>DPS</th></tr></thead>
      <tbody>${rows}</tbody></table>` : '<p>中央上の「黒龍閃」を解放すると、途中の「攻撃力+40」も同時に取得してDPSを表示します。</p>'}
    <p class="bonus-summary">${bonus || 'DPS補正なし'}</p>
    </section>
    <div class="dps-notes">
      ${heading('皆殺しの誓い',`<small>${tree.levels.mastery === 5 ? '解放済み' : '必殺の極意 Lv.5'}</small>`)}
      ${speedForm()}
      <p>速さ1,000につきクリティカル最大倍率が0.5上がる想定です。Lv.5で入力値に応じた補正を物理・魔法の両方に掛けます。空欄で適用すると補正を外せます。</p>
      ${assassinEyeNote(modifiers)}
      ${heading('計算の前提')}
      <p>表の威力は1回の発動で当たる全ヒットの合計です。精神集中は物理分、魔導眼は魔法分を強化し、再使用秒数で割ります。</p>
      <p>隠密をオンにした技だけ、毎回隠密状態から使う想定です。エレナイの検証値を参考に、黒龍閃・黒龍滅波は各レベルで200、影斬りは150×2、大影切断は250×2＋150×2の物理追撃を加算します。</p>
      <p>${delayed ? `毒手は全段で威力${delayed}です。` : ''}影斬りの毒などの継続ダメージ、割合ダメージ、敵の耐性変化は集計に含めていません。</p>
    </div>`, 'dps-dialog assassin-dps')
  bindSpeedForm()
}

function speedForm() {
  return `<form id="critSpeedForm" class="speed-form">
    <label for="critSpeed">発動時の速さ</label>
    <input id="critSpeed" type="number" min="0" step="1" max="9007199254740991" placeholder="未設定" inputmode="numeric" value="${tree.critSpeed || ''}">
    <button class="primary" type="submit">適用</button>
  </form>`
}
function bindSpeedForm() {
  $('#critSpeedForm').onsubmit = e => {
    e.preventDefault()
    if (tree.setCritSpeed(Number($('#critSpeed').value))) render()
    showDps()
    $('#critSpeedForm button').focus({preventScroll:true})
  }
}

function showGuardianDps({skills, skillTotal, modifiers}) {
  const heavy = tree.byId.get('heavy')
  const lv = tree.level(heavy)
  const power = lv && SkillTree.details(heavy,lv).counterPower
  const subtotal = defense => skills.filter(r => r.defenseBased === defense).reduce((s,r) => s + r.value,0).toFixed(1)
  showDialog('ガーディアンDPSの内訳', `<section>
    <div class="cast-sum">
      <span>攻撃力参照<b>${subtotal(false)}</b></span>
      <span>防御力参照<b>${subtotal(true)}</b></span>
      <span>スキルDPS<strong>${skillTotal.toFixed(1)}</strong></span>
    </div>
    ${heading('攻撃スキル')}
    ${skills.length ? `<table>
      <thead><tr><th>スキル</th><th>威力</th><th>再使用</th><th>DPS</th></tr></thead>
      <tbody>${skills.map(r => `<tr>
        <th scope="row">${art(r.node)}<span>${r.name}<small>Lv.${r.level}　${r.defenseBased ? '防御力' : '攻撃力'} ${signed(r.defenseBased ? modifiers.defense : modifiers.physical)}%</small></span></th>
        <td>${r.power}</td><td>${seconds(r.interval)}秒</td><td>${r.value.toFixed(1)}</td></tr>`).join('')}</tbody></table>` :
        '<p>「突撃」から下の枝にある4種の攻撃を、解放するとここに表示します。</p>'}
    </section>
    ${heading('反撃時の追加威力')}
    ${power ? `<div class="buff-list"><div class="enabled">${art(heavy)}<span>${nameOf(heavy)} Lv.${lv}</span><b>+${power}</b><small>／回</small></div></div>` :
      '<p>ヘヴィーカウンターを解放すると、反撃1回あたりの追加威力を表示します。</p>'}
    <div class="dps-notes">
      <p>ギガントクラッシュと弩級肉弾撃は防御力、ほかの攻撃は攻撃力を参照します。威力を再使用時間で割り、強化中の各能力の上昇率を反映した参考値です。合計には丸める前の数値を使います。</p>
      <p>固定値や強化の持続時間は計算に含めません。反撃は敵の攻撃頻度、ランサーインパクトの追加ダメージは敵の残りHPで変わるため、DPSから除いています。</p>
    </div>`, 'dps-dialog guardian-dps')
}

function showDps() {
  if (tree.equipped.length) return showLinkedDps(tree.dps())
  if (tree.job.id === 'guardian') return showGuardianDps(tree.dps())
  if (tree.job.id === 'magicKnight') return showMagicKnightDps(tree.dps())
  if (tree.job.id === 'assassin') return showAssassinDps(tree.dps())
  if (tree.job.id === 'monk') return showMonkDps(tree.dps())
  if (['cleric','dragSaber'].includes(tree.job.id)) return showSplitDps(tree.dps())
  if (tree.job.dpsMode === 'bestCast') return showCastDps(tree.dps())
  const { buffs, skills, skillTotal } = tree.dps()
  const options = tree.nodes.filter(n => n.dpsBonus)
  showDialog(tree.job.name + 'DPSの内訳', `<section>
    ${heading('解放した攻撃スキル', `<strong>${skillTotal.toFixed(1)}</strong>`)}
    ${skills.length ? `<table class="${tree.customSpeeds ? 'timed-skills' : ''}"><thead><tr><th>スキル</th><th>基礎</th>${tree.customSpeeds ? '<th>再使用</th>' : ''}<th>補正後</th></tr></thead>
      <tbody>${skills.map(r => `<tr><th scope="row">${art(r.node)}${r.name} <small>Lv.${r.level}</small>${followUpNote(r)}</th>
        <td>${r.base.toFixed(1)}</td>${tree.customSpeeds ? `<td>${seconds(r.interval)}秒</td>` : ''}<td>${r.value.toFixed(1)}</td></tr>`).join('')}</tbody></table>` :
      '<p>攻撃スキルを解放すると、ここにDPSが表示されます。</p>'}
    </section>
    ${heading(tree.job.hpCondition ? '物理攻撃のDPS補正' : 'Lv.5のDPS補正')}
    <div class="buff-list">${options.map(n => `<div class="${buffs.includes(n) ? 'enabled' : ''}">
      ${art(n)}<span>${n.dpsLevel ? n.name + ' Lv.' + n.dpsLevel : n.finalName}${n.dpsRequiresLowHp ? `<span class="condition"> ${lowHpLabel}</span>` : ''}</span><b>+${n.dpsBonus * 100}%</b><small>${buffs.includes(n) ? '適用中' : '未適用'}</small>
    </div>`).join('')}</div>
    <div class="dps-notes"><p>${tree.job.name}の各攻撃スキルの威力を再使用秒数で割り、適用中の倍率を掛け合わせます。攻撃力+40などの固定値は除き、表示時に小数第1位へ丸めています。</p>
    ${tree.job.hpCondition ? `<p>${hpNote()} 血獄撃は${lowHpLabel}のとき、本体200に物理追撃400を加えて威力600で計算します。渾身薙ぎは敵1体分、魂震練気斬は物理と魔法の両方を数え、物理分にだけ補正を掛けます。</p>
      <p>熾烈なる報復の物理クリティカル倍率+1は「1 ÷ 2 × 0.5」で換算します。発動回数が敵に左右される反撃は含めません。威力はGameWithの2024年9月時点の参考値です。</p>` :
      '<p>砂嵐の陣はクリティカル倍率+0.5を「0.5 ÷ 2 × 0.5」で換算します。</p>'}</div>`, 'dps-dialog')
}
$('#points').onclick = showDps

// 読み込み操作を行うまでは必ず0 SPから開始する。職業別に3件までローカル保存。
function showSaves() {
  const canSave = tree.hasBuild || tree.costumeInterval !== CostumeSkills.defaultInterval ||
    tree.actionTime !== CostumeSkills.defaultTime || tree.swapTime !== CostumeSkills.defaultTime || tree.customSpeeds ||
    tree.attackGear || SkillTree.attackKeys.some(key => tree[key] !== null) || Object.keys(tree.damageStats).length > 0
  const key = 'genso.skills.v1.' + tree.job.id
  let slots
  try {
    slots = JSON.parse(localStorage.getItem(key) || '[null,null,null]')
    if (!Array.isArray(slots) || slots.length !== 3) throw Error()
  } catch {
    showDialog('保存・読込', '<p>このブラウザでは保存データを読み込めません。ブラウザのストレージ設定をご確認ください。</p>')
    return
  }
  // 旧版の構成もプレビューと読込を揃え、別のスロットへの保存では原本を維持する。
  const builds = tree.job.migrateSave ? slots.map(tree.job.migrateSave) : slots
  showDialog('保存・読込', `<p>${tree.job.name}の振り分けをこのブラウザに保存します。次回はここから読み込めます。</p>
    ${builds.some((build,i) => build !== slots[i]) ? '<p>以前の構成は、現在使えるスキルだけで使用SPを再計算しています。</p>' : ''}
    <div class="slots">${builds.map((value,i) => {
      const valid = tree.valid(value)
      const spent = valid && Object.values(value.levels).reduce((sum,v)=>sum+v,0)
      const report = valid && tree.dpsForBuild(value, true)
      const names = valid && report.equipped.map(n => n.name).join('・')
      const stealth = valid && tree.stealthIds(value).map(id => {
        const n = tree.byId.get(id) || inheritance.skills.get(id)
        const level = n.source ? 1 : value.levels[id]
        if (!level || !SkillTree.supportsStealth(n, level)) return ''
        return level === n.max && n.finalName || n.name
      }).filter(Boolean).join('・')
      const conditions = valid && [
        ...Object.entries(value.damageStats || {}).map(([key, v]) => SkillTree.damageLabels[key] + v + (key.endsWith('Crit') ? '%' : '')),
        (value.costumes?.length || value.costumeInterval != null) &&
          'オシャレ間隔' + (value.costumeInterval === 0 ? '制限なし' : (value.costumeInterval ?? CostumeSkills.defaultInterval) + '秒'),
        value.actionTime && '最短操作' + value.actionTime + '秒', value.swapTime != null && '持ち替え' + value.swapTime + '秒',
        value.attackGear && AttackGear.summary(value.attackGear),
        report.attackSpeeds.attackSpeed != null && '攻撃速度' + report.attackSpeeds.attackSpeed + (report.attackInterval === null ? '（内訳を確認）' : ''),
        report.attackSpeeds.baseAttackSpeed != null && '基礎' + report.attackSpeeds.baseAttackSpeed,
        report.attackSpeeds.rightAttackSpeed != null && '右手' + report.attackSpeeds.rightAttackSpeed,
        value.castSpeed && '詠唱速度' + value.castSpeed, value.cooldownSpeed && 'クールダウン速度' + value.cooldownSpeed,
        value.lowHp && lowHpLabel, value.maxHits && '最大ヒット', value.waitForCast && '詠唱の合間', value.includeCasts && '詠唱ありも使用',
        value.critSpeed && '速さ' + value.critSpeed, value.stance && tree.byId.get(value.stance).name].filter(Boolean)
      return `<section><div><b>構成 ${i+1}</b>${valid ? `<em>${spent} SP</em>
        <small>${tree.job.name}DPS ${report.combinedDps.toFixed(1)}${conditions.length ? '（' + conditions.join('・') + '）' : ''}</small>
        ${stealth ? `<small>隠密で使用　${stealth}</small>` : ''}
        ${report.costume.rows.length ? `<small>オシャレ　${report.costume.rows.map(r => r.node.item).join('・')}</small>` : ''}
        ${names ? `<small>継承　${names}</small>` : ''}` : '<small>未保存</small>'}</div>
        <button class="outlined" data-load="${i}" ${valid?'':'disabled'}>読込</button>
        <button class="outlined" data-write="${i}" ${canSave?'':'disabled'}>${value?'上書き':'保存'}</button></section>`
    }).join('')}</div>${canSave ? '' : '<p>スキルや継承、オシャレ、速度、与ダメージの項目を設定すると保存できます。</p>'}`)
  modal.querySelectorAll('[data-write]').forEach(b => b.onclick = () => {
    const i = Number(b.dataset.write)
    const save = () => {
      slots[i] = tree.snapshot()
      try {
        localStorage.setItem(key, JSON.stringify(slots))
        modal.close()
        notify('構成 '+(i+1)+' に保存しました')
      } catch {
        showDialog('保存できません', '<p>ブラウザのストレージ容量やプライバシー設定をご確認ください。</p>')
      }
    }
    if (!slots[i]) return save()
    confirmAction('構成を上書き', `構成 ${i+1} を現在の振り分けに置き換えます。`, save, '上書き', showSaves)
  })
  modal.querySelectorAll('[data-load]').forEach(b => b.onclick = () => {
    const value = builds[b.dataset.load]
    const missing = inheritance.missing(tree, value)
    const load = () => {
      if (!inheritance.load(tree, value)) return
      modal.close()
      select(null)
      mapView.home(true)
      notify('構成 '+(Number(b.dataset.load)+1)+' を読み込みました')
    }
    if (!missing.size) return load()
    const changes = [...missing].map(([src, steps]) => src.job.name + ' ＋' + steps.size + ' SP').join('、')
    confirmAction('継承元のスキルを復元', `継承に必要なマスをLv.1で追加解放します（${changes}）。元の職業で取得済みのレベルは保ちます。追加分は各職業で「元に戻す」が使えます。`, load, '復元して読込', showSaves)
  })
}
$('#saves').onclick = showSaves
$('#help').onclick = () => showDialog('使い方', `
  ${heading('スキルを選ぶ')}
  <p>上部のアイコンで${jobs.map(job => job.name).join('、')}を切り替えられます。振り分けと「元に戻す」の履歴は職業ごとに残ります。中央の職業マスが起点です。朱色の輪が付いたマスの横の「▲」でスキルを解放し、もう一度押すとレベルが上がります。PCでは操作したスキルの詳細が右欄に表示されます。アイコンを選ぶと、鍵が付いていても詳細を確認できます。</p>
  ${heading('継承スキル')}
  <p>ツリーやスキル一覧で、アイコンの左上に金色の鎖マークが付いたスキルを選択継承できます。元の職業でスキルを解放し、使いたい職業に切り替えて「継承スキル」を開きます。基本職が複数ある場合は系統を選びます。竜職は転職クエスト達成済みとして全系統で使えます。</p>
  <p><a href="https://genso-kouryaku.com/selectskill/" target="_blank" rel="noopener noreferrer">選択継承</a>は合計3つまで、すべてLv.1で使用します。元のマスを解除すると、他の職業でも効果がなくなります。[継承]の能力マスは同系統の全職業に自動で反映され、枠を使いません。</p>
  ${heading('オシャレスキル')}
  <p>SR・LRの装備を複数選んで職業ごとに保存できます。SPや継承枠は使いません。補助スキルは効果の確認と保存のみです。</p>
  <p>無詠唱の攻撃は再使用ごとに別枠で加算します。詠唱ありの攻撃は共通の使用間隔（初期値10秒で毎分6回まで）と空き時間の範囲で使い、連発技と置き換えた分を引きます。操作と持ち替えの秒数は「計算設定」で調整できます。</p>
  ${heading('レベルとポイント')}
  <p>解放・レベルアップには各1 SPを使います。スキルはLv.5まで、能力上昇と自動継承のマスは1段階です。詳細画面でもスキル名の右の上下ボタンでレベルを変更できます。レベルのタブは効果の確認用です。使用SPの合計に制限はありません。</p>
  <p>途中に「攻撃力+40」などの能力マスがある場合は、その先のスキルの「▲」で一緒に解放できます。アイコンの上に必要なSPを表示します。「元に戻す」でまとめて取り消せます。</p>
  <p>「▼」で1段階下げます。Lv.1から下げると解放を取り消します。先にも取得したマスがある場合は、確認してからその枝をまとめて解除できます。「元に戻す」で復元できます。</p>
  ${heading('能力上昇')}
  <p>取得済みのパッシブと、自分にかけた強化魔法の効果を合計します。「強化込み」から防御効率やクリティカル倍率を含む全能力の内訳を確認できます。ファイターの「${lowHpLabel}」をオンにすると、血獄撃・戦士の誇り・不屈の挑発・アダマントガードの条件付き効果も反映します。</p>
  <p>モンクのLv.1〜4のかまえは最後に操作した1つを反映します。複数取ると「かまえ切替」から選べます。Lv.5になったかまえは併用できます。</p>
  <p>ドラグランサーのレイジとスタンス、ドラグバスターの3種の属性盾は、各グループから1つだけ反映します。「強化切替」「属性盾切替」で使用中のスキルを変更できます。</p>
  ${heading('与ダメージ')}
  <p>「スクショから読み込む」で、武具装備の「詳細ステータス」を開いた横向きの画像から、速度3項目と攻撃ステータス5項目を読み取れます。数字を確認してから反映してください。画像はこの端末内で処理し、保存しません。</p>
  <p>職業情報で攻撃力・魔法攻撃力・知力とクリ倍率を入力すると、通常攻撃や各スキルのダメージを試算できます。「スキル別に見る」で解放済みの攻撃と継承技を比較できます。未解放の技も詳細のレベルタブで試せます。</p>
  ${damageGuide()}
  ${heading('詠唱速度とクールダウン速度')}
  <p>職業情報か左上のDPS内訳で、詳細ステータスの最終値を入力します。入力中に再計算され、職業ごとに保存できます。継承技にも使用中の職業の速度を適用します。「等倍」で両方100に戻せます。</p>
  <p>詠唱時間は基本の 50 ÷（詠唱速度 − 50）倍です。再使用時間は基本の 100 ÷ クールダウン速度 倍と仮定しています。ツリーの詠唱速度上昇は入力値に含めてください。</p>
  ${heading('攻撃速度と通常攻撃')}
  ${attackGuide}
  ${heading('参考DPS')}
  <p>スキル詳細で「隠密で使用」をオンにした技は、毎回隠密状態から使う想定です。DPS内訳の「隠密」でも追撃を個別に切り替えられます。継承技はセットした職業ごとに設定できます。以前の構成で「隠密時」がオンの場合、対象の技すべてがオンで読み込まれます。</p>
  <p>アサシンは黒龍閃、黒龍滅波、影斬りの追撃を別々に試せます。精神集中は物理分を強化し、Lv.5の魔導眼は魔法分を強化します。「皆殺しの誓い」は左上のDPS内訳で発動時の速さを入力すると補正を反映します。</p>
  <p>モンクは猛虎砲と魔狼千牙拳で隠密を指定できます。「最大ヒット」で聖魔群狼拳の手数と魔狼千牙拳の追撃回数が変わります。</p>
  <p>スキルDPSは選択中の職業の攻撃スキルと、セットした継承スキルから計算します。オシャレを選ぶとその純増分も加算します。左上の数値を押すと、スキルごとのDPSと適用中の補正を確認できます。</p>
  <p>クレリックは詠唱なしの攻撃3種を再使用ごとに使う想定です。回復魔法の「回復」欄にはスキル固有の数値と回数を表示します。実際に回復するHPはキャラクターの能力などで変わります。</p>
  <p>ドラグランサーは連発できる突きのうちDPSの高い1つと、詠唱なしの攻撃を合算します。ドラグセイバーは「${lowHpLabel}」でLv.5の連撃3種の追撃を試せます。</p>
  <p>ドラグバスターの魔導銃はLv.1〜4で再使用待ちを共有するため、1種だけ採用します。Lv.5は個別に加算し、エレメントブラスターの詠唱中は他の詠唱攻撃を重ねません。</p>
  <p>ウォーロックは「生命枯渇」を連発し、「サンダーブレイク」か「双雷爆」を加算します。詠唱と再使用待ちが両方あるドレイン系は内訳で単体DPSを確認できます。闇の福音の追加効果、死神の衣の魔法威力上昇、吸収魔法の追加回復はそれぞれのスキルで隠密を指定します。</p>
  <p>ガーディアンはギガントクラッシュと弩級肉弾撃に防御力、それ以外の攻撃に攻撃力の上昇率を掛けます。反撃1回あたりの追加威力は内訳で確認できます。</p>
  <p>マジックナイトは詠唱なしのアロー3種とマジックスラストを計算します。DPS内訳で「詠唱ありも使う」をオンにすると、マジックウェイブとマジックサージも詠唱と再使用の合計時間ごとに使います（両速度100なら32秒ごと）。</p>
  <p>ビショップはホーリーアローとディバインアローのうち、連発できてDPSの高い方を使います。ホーリーアローはLv.5で詠唱なしになり、連発する魔法に加算されます。グリムケージのDPSは参考値です。</p>
  <p>ウィザードは、再使用待ちのない詠唱魔法でDPSが最も高い1つを連発します。詠唱なしの攻撃魔法は再使用ごとに使い、すべて加算します。レベルや「最大ヒット」を変えると自動で計算し直します。</p>
  <p>ウィザード、ビショップ、ウォーロック、ドラグランサー、ドラグバスターで連発と詠唱なしの攻撃を両方取得すると、DPS内訳に「詠唱の終了を待つ」が表示されます。オンにすると、再使用待ちが終わった魔法を詠唱の合間に使う場合を試せます。</p>
  <p>攻撃力+40などの固定値はDPS計算から除いています。HPの条件やLv.5での性能の変化によって、レベルを上げるとDPSが下がることもあります。</p>
  ${heading('マップ操作')}
  <p>ドラッグで移動、ホイールやピンチで拡大・縮小できます。左下の枠のボタンで全体に戻ります。中央の職業マスを選ぶと、職業情報に戻ります。</p>
  ${heading('データについて')}
  <p>非公式のシミュレーターです。スキルの説明・消費MPは
    GameWith NFTの<a href="https://gamewith-nft.jp/genso-kishi/p5939" target="_blank" rel="noopener noreferrer">シーフ</a>、<a href="https://gamewith-nft.jp/genso-kishi/p5679" target="_blank" rel="noopener noreferrer">ファイター</a>、<a href="https://gamewith-nft.jp/genso-kishi/p5961" target="_blank" rel="noopener noreferrer">ウィザード</a>、<a href="https://gamewith-nft.jp/genso-kishi/p5986" target="_blank" rel="noopener noreferrer">クレリック</a>、<a href="https://gamewith-nft.jp/genso-kishi/p6018" target="_blank" rel="noopener noreferrer">モンク</a>、<a href="https://gamewith-nft.jp/genso-kishi/p6697" target="_blank" rel="noopener noreferrer">アサシン</a>、<a href="https://gamewith-nft.jp/genso-kishi/p6007" target="_blank" rel="noopener noreferrer">ビショップ</a>、<a href="https://gamewith-nft.jp/genso-kishi/p6750" target="_blank" rel="noopener noreferrer">マジックナイト</a>、<a href="https://gamewith-nft.jp/genso-kishi/p6778" target="_blank" rel="noopener noreferrer">ガーディアン</a>、<a href="https://gamewith-nft.jp/genso-kishi/p6673" target="_blank" rel="noopener noreferrer">ウォーロック</a>の一覧を参考にしています。</p>
  <p>選択継承の対象はエレナイRの職業別スキル表の継承印を参考にしています。元素騎士の実際の継承対象とは異なる場合があります。威力と再使用時間は各職業のツリーのLv.1と共通です。</p>
  <p>各職業のクエスト報酬は「骨までしゃぶって」「美味しく飲むコツ」「最強目指してコツコツと」までを収録しています。</p>
  <p>竜職はエレナイRの<a href="https://genso-kouryaku.com/skill-draglancer/" target="_blank" rel="noopener noreferrer">ドラグランサー</a>、<a href="https://genso-kouryaku.com/skill-dragsaber/" target="_blank" rel="noopener noreferrer">ドラグセイバー</a>、<a href="https://genso-kouryaku.com/skill-dragbuster/" target="_blank" rel="noopener noreferrer">ドラグバスター</a>を参照しました。セイバー7系統、バスター8系統のLv.2以降は12月13日の修正表の威力と説明欄に合わせました。ランサーの継承HP+300とバスターの継承知力+150は、同じクエストの他職の報酬から推定した値です。</p>
  <p>ウォーロックの分岐は<a href="https://www.marcsimz.com/gensokishi-warlock/" target="_blank" rel="noopener noreferrer">ゲーム画面</a>を参考にし、継承知力はGameWithの+150に合わせました。攻撃6種のLv.2以降は12月13日の威力修正表を参照しています。</p>
  <p>ガーディアンの分岐は<a href="https://www.marcsimz.com/gensokishi-guardian/" target="_blank" rel="noopener noreferrer">ゲーム画面</a>を参考にしています。パイルバンカーの先の継承HPはクエスト報酬の+300、一心盾の先は旧画面の+40として計算しています。攻撃4種のLv.2以降は12月13日の威力修正表に合わせました。</p>
  <p>マジックナイトの分岐は<a href="https://www.marcsimz.com/gensokishi-magicknight/" target="_blank" rel="noopener noreferrer">ゲーム画面</a>を参考にし、継承HPはGameWithの+300を採用しました。攻撃6種のLv.2以降には12月13日の威力修正表を使っています。</p>
  <p>皆殺しの誓いの速さによる補正は<a href="https://note.com/sulebox/n/nec5023d64563" target="_blank" rel="noopener noreferrer">SULEBOXの構成例</a>を参考にしています。Lv.2以降の本体威力は12月13日の修正表の数値欄を使っています。</p>
  <p>死神の眼・死神の殺意のクリ値と倍率、隠密追撃、影斬りの毒はエレナイ潜在禁書庫の<a href="https://sites.google.com/view/senzai-etigoya/ホーム/職業スキル/アサシン" target="_blank" rel="noopener noreferrer">アサシン</a>の参考値です。血獄撃の火事場追撃は同サイトの<a href="https://sites.google.com/view/senzai-etigoya/ホーム/職業スキル/ファイター" target="_blank" rel="noopener noreferrer">ファイター</a>でも確認しています。</p>
  <p><a href="https://sites.google.com/view/senzai-etigoya/ホーム/職業スキル/ドラグセイバー" target="_blank" rel="noopener noreferrer">ドラグセイバー</a>と<a href="https://gamewith-nft.jp/genso-kishi/p6018" target="_blank" rel="noopener noreferrer">モンク</a>は発動条件と追撃回数を参照し、追撃1発の威力を修正表の本体1発分と同じと仮定しています。</p>
  <p>モンクの攻撃3種はLv.2以降に威力修正表の値を使用しています。聖魔群狼拳のLv.1は1撃100と仮定しています。</p>
  <p>クレリックの攻撃3種はLv.2以降に威力修正表の値を使用しています。「[継承]HP+300」の位置は資料から推定しています。</p>
  <p>シーフは検証用スプレッドシートの威力・再使用時間を使用しています。ファイター、ウィザード、ビショップはGameWithの2024年9月時点の値を使用しています。ヘルフレイムの1撃時の威力は<a href="https://universeandspirit.com/2022/12/07/aria-speed-gensokishi/" target="_blank" rel="noopener noreferrer">詠唱速度の解説</a>も参照しています。</p>
  <p>マスの位置と接続はゲーム画面を基にしています。ビショップの分岐と継承値は<a href="https://note.com/genso_uni/n/n43e8a6926e92" target="_blank" rel="noopener noreferrer">ビショップのツリー画像</a>で確認しています。ゲーム本体とは連携していません。</p>`, 'help-dialog')
document.addEventListener('keydown', e => {
  if (modal.open || e.target.matches?.('input')) return
  if (e.key === 'Escape') select(null)
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
    e.preventDefault()
    undo()
  }
})
useJob(jobs[0].id)
