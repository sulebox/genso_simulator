'use strict'

function inheritLabel(short = false) {
  if (returnTo) return icon('left') + (short ? '継承へ戻る' : '継承画面へ戻る')
  return icon('inherit') + (short ? '継承' : '継承スキル') + `<b>${tree.equipped.length}/${Inheritance.limit}</b>`
}

function openInheritance() {
  if (!returnTo) return showInheritance()
  const {target, key} = returnTo
  useJob(target, null, true)
  showInheritance({key})
}

function difference(after, before) {
  const value = after - before
  return Math.abs(value) < 0.05 ? '±0.0' : (value > 0 ? '+' : '') + value.toFixed(1)
}

// 継承先のツリーと同じ試算で、各候補を加えたときの増減を表示する。
function showInheritance({filter = '', key = '', scroll = 0, expanded = []} = {}) {
  const {job, base, equipped} = tree
  const paths = inheritance.paths(job.id)
  const sources = inheritance.sources(tree)
  const name = id => trees.get(id).job.name
  const options = ids => ids.map(id => `<option value="${id}">${name(id)}</option>`).join('')
  const report = tree.dps()
  const native = tree.dpsForBuild({...tree.snapshot(), links:[]})
  const slots = Array.from({length:Inheritance.limit}, (_, i) => {
    const n = equipped[i]
    if (!n) return `<div class="slot-empty">${icon('plus')} 空き枠</div>`
    return `<button data-clear="${n.id}" aria-label="${n.name}を外す" title="${n.sourceName}の${n.name}を外す">
      ${art(n)}<span>${n.name}</span>${icon('close')}</button>`
  }).join('')
  const choices = [...inheritance.skills.values()].filter(n => sources.includes(n.source))
  function candidate(n) {
    const learned = inheritance.unlocked(n)
    const used = equipped.includes(n)
    const d = tree.details(n, 1)
    const plan = learned && tree.linkPlan(n.id)
    const row = report.skills.find(r => r.node === n)
    let action = 'セット'
    if (used) action = '外す'
    else if (!learned) action = '解放元へ'
    else if (!plan) action = '満枠'
    const timing = [d.power && '威力 ' + d.power, d.cast && '詠唱 ' + seconds(d.cast) + '秒',
      d.cooldown && '再使用 ' + seconds(d.cooldown) + '秒'].filter(Boolean).join('　')
    let hint = ''
    if (used && n.stance) hint = n === tree.linkedShield ? '効果中' : '待機中'
    if (used && row) hint = row.contribution ? 'DPS ' + row.contribution.toFixed(1) : '参考値のみ'
    if (!used && plan && (d.power || n.statBonus)) {
      const delta = difference(tree.dpsForBuild(plan).combinedDps, report.combinedDps)
      if (d.power || delta !== '±0.0') hint = 'DPS ' + delta
    }
    const cost = d.hpCostPercent ? 'HP ' + d.hpCostPercent + '%' : 'MP ' + d.mp
    return `<div class="candidate${used ? ' using' : ''}${learned ? '' : ' unavailable'}">
      <details data-skill="${n.id}" ${expanded.includes(n.id) ? 'open' : ''}>
        <summary>${art(n)}<span><b>${n.name}</b>${icon('down')}
          <small>${n.sourceName}　${hint ? `<em>${hint}</em>` : d.type}</small></span></summary>
        <p>Lv.1　${cost}　${timing}<br>${d.effect}${d.extraRecovery ? `<br>追加HP回復　与ダメージの${d.extraRecovery}%` : ''}</p>
      </details>
      ${used ? stealthSwitch(n, 1) : ''}
      <button class="${learned && !used ? 'primary' : 'outlined'}" data-pick="${n.id}"
        aria-label="${n.name}　${action}" ${learned && !plan ? 'disabled' : ''}>${action}</button>
    </div>`
  }
  const filtered = choices.filter(n => !filter || n.source === filter)
  const learned = filtered.filter(n => inheritance.unlocked(n))
  const locked = filtered.filter(n => !inheritance.unlocked(n))
  const atLimit = equipped.length === Inheritance.limit
  const note = equipped.filter(n => n.stance).length > 1 ? '属性盾は最後にセットした1つの効果だけが有効です。' : atLimit ? '入れ替えるには、セット中の枠を押して外してください。' :
    '継承元で金色の鎖マークが付いたスキルを解放すると、Lv.1で使えます。'
  const total = report.combinedDps.toFixed(1)
  showDialog('継承スキル', `<section class="inherit-head">
    <div class="inherit-top"><strong>${jobMark(job.id)}${job.name}</strong>
      ${paths.length > 1 ? `<label>基本職 <select id="baseJob">${options(paths)}</select></label>` : `<span>${name(base)}系</span>`}
    </div>
    <div class="inherit-dps" aria-live="polite">セット中 <b>${equipped.length} / ${Inheritance.limit}</b>
      <button data-linked-dps>DPS <b>${total}</b> <em>${difference(report.combinedDps, native.combinedDps)}</em>${icon('info')}</button></div>
    <div class="link-slots">${slots}</div>
    <p>${note}</p>
    <div class="inherit-filter">${heading('継承元', `<select id="sourceFilter" aria-label="継承元で絞り込む">
      <option value="">すべての職業</option>${options(sources)}</select>`)}</div>
  </section>
  <div id="candidates" class="rows">
    ${learned.length ? learned.map(candidate).join('') : '<p class="no-linked">表示中の職業に解放済みの継承スキルはありません。</p>'}
    ${locked.length ? heading('未解放', '<small>継承元のツリーへ移動</small>') + locked.map(candidate).join('') : ''}
  </div>`, 'inherit-dialog')
  const box = $('#candidates')
  bindStealthSwitches(modal, () => {
    const open = [...box.querySelectorAll('details[open]')].map(el => el.dataset.skill)
    showInheritance({filter, scroll:box.scrollTop, expanded:open})
  })
  const picker = $('#sourceFilter')
  picker.value = filter
  picker.onchange = () => {
    showInheritance({filter:picker.value})
    $('#sourceFilter').focus({preventScroll:true})
  }
  if ($('#baseJob')) {
    $('#baseJob').value = base
    $('#baseJob').onchange = e => {
      const next = e.target.value
      const removed = equipped.filter(n => !inheritance.sources(tree,next).includes(n.source))
      const changeBase = () => {
        tree.switchBase(next)
        render()
        showInheritance()
        $('#baseJob').focus({preventScroll:true})
      }
      if (!removed.length) return changeBase()
      confirmAction('基本職の変更', `${name(next)}系に切り替えると、${removed.map(n => n.name).join('、')}が継承枠から外れます。継承元の振り分けは残ります。`,
        changeBase, '切り替える', () => showInheritance({filter}))
    }
  }
  modal.querySelector('[data-linked-dps]').onclick = () => showLinkedDps(report)
  modal.querySelectorAll('[data-pick],[data-clear]').forEach(button => button.onclick = () => {
    const id = button.dataset.pick || button.dataset.clear
    const n = inheritance.skills.get(id)
    if (!inheritance.unlocked(n)) {
      modal.close()
      useJob(n.source, {target:job.id, key:id})
      selected = tree.byId.get(n.localId)
      preview = 1
      mapView.reveal(selected,true)
      render()
      notify(n.name + ' を解放後、「継承へ戻る」で' + job.name + 'に戻れます')
      return
    }
    if (!tree.toggleLink(id)) return
    const open = [...box.querySelectorAll('details[open]')].map(el => el.dataset.skill)
    const offset = box.scrollTop
    render()
    showInheritance({filter, scroll:offset, expanded:open})
    const next = modal.querySelector(`[data-pick="${id}"]`)
    if (button.dataset.pick && next) next.focus({preventScroll:true})
  })
  box.scrollTop = scroll
  if (key) {
    const target = box.querySelector(`[data-pick="${key}"]`)
    target?.scrollIntoView({block:'nearest'})
    target?.focus({preventScroll:true})
  }
}

// 物理・魔法・複合攻撃が混在するので、継承中は全職共通の内訳にする。
function showLinkedDps(report) {
  const {skills, combinedDps, equipped, bestCast, instants, fallback, sharedCast} = report
  const plain = tree.dpsForBuild({...tree.snapshot(), links:[]}).combinedDps
  const diff = difference(combinedDps, plain)
  function table(rows, included) {
    if (!rows.length) return ''
    return `<table><thead><tr><th>スキル</th><th>威力</th><th>間隔</th><th>DPS</th></tr></thead>
      <tbody>${rows.map(r => {
        const n = r.node
        const origin = n.source ? '継承・' + n.sourceName + ' ' : ''
        const use = r === bestCast ? ' 連発' : r === sharedCast ? ' 共有' : r === fallback ? ' 詠唱' : ''
        return `<tr class="${n.source ? 'from-job' : ''}"><th>${art(n)}${r.name}
          <small>${origin}Lv.${r.level}${use}</small>${followUpNote(r)}</th><td>${r.power}</td>
          <td>${seconds(r.useInterval ?? r.interval)}秒</td><td>${(included ? r.contribution : r.value).toFixed(1)}</td></tr>`
      }).join('')}</tbody></table>`
  }
  const used = skills.filter(r => r.contribution != null)
  const other = skills.filter(r => r.contribution == null)
  const support = equipped.filter(n => !n.power)
  const factors = [['物理',report.factor],['魔法',report.magicFactor],['防御力参照',report.defenseFactor]]
    .filter(([,value]) => value !== 1).map(([name,value]) => name + ' ×' + Number(value.toFixed(4))).join('　')
  const setting = (id, text) => `<label class="condition-setting"><input id="${id}" type="checkbox" role="switch"
    ${tree[id] ? 'checked' : ''}>${text}</label>`
  showDialog(tree.job.name + 'DPSの内訳', `<section>
    <div class="cast-sum"><span>継承前<b>${plain.toFixed(1)}</b></span><span>増減<b>${diff}</b></span>
      <span>継承込み<strong>${combinedDps.toFixed(1)}</strong></span></div>
    <button class="outlined manage-links" data-manage>${icon('inherit')} 継承スキル　${equipped.length} / ${Inheritance.limit} ${icon('right')}</button>
    ${cloakSetting()}
    ${bestCast && instants.length ? setting('waitForCast','詠唱の終了を待つ') : ''}
    ${tree.job.optionalCasts && !instants ? setting('includeCasts','詠唱ありも使う') : ''}
    ${used.length ? heading('DPSに含めた攻撃スキル') + table(used,true) : '<p>加算する攻撃スキルはありません。</p>'}
    ${other.length ? heading('合計に含めない攻撃','<small>参考値</small>') + table(other,false) : ''}
    ${support.length ? heading('その他の継承スキル') + support.map(n => `<p>${n.name} Lv.1（${n.sourceName}）${n.stance && n !== tree.linkedShield ? '待機中' : ''}<br>${SkillTree.details(n,1).effect}</p>`).join('') : ''}
    ${tree.job.speedCondition ? heading('皆殺しの誓い') + speedForm() : ''}
    ${factors ? `<p class="factor-note">${factors}</p>` : ''}
    <div class="dps-notes">
      ${tree.job.speedCondition ? assassinEyeNote(report.modifiers) : ''}
      <p>継承技はLv.1の威力と使用間隔を使います。物理・魔法・防御力を参照する攻撃に、それぞれの補正を掛けて合計しています。固定の能力値、継続ダメージ、回復量、反撃は含めません。</p>
      ${skills.some(r => !r.instant) ? '<p>再使用待ちがない詠唱技はDPSが最も高い1つだけを連発し、無詠唱の攻撃を合間に使います。連発がないときは、詠唱と再使用待ちの両方がある継承技や共有の魔導銃から1つを採用します。</p>' : ''}
      ${tree.job.optionalCasts && instants ? '<p>継承技の詠唱中はマジックウェイブとマジックサージを重ねません。</p>' : ''}
    </div>
  </section>`,'dps-dialog linked-dps wizard-dps')
  modal.querySelector('[data-manage]').onclick = () => showInheritance()
  if (tree.job.speedCondition) bindSpeedForm()
  const condition = (id, update) => {
    const input = modal.querySelector('#' + id)
    if (input) input.onchange = () => {
      update(input.checked)
      render()
      showLinkedDps(tree.dps())
      modal.querySelector('#' + id).focus({preventScroll:true})
    }
  }
  condition('waitForCast', value => tree.setWaitForCast(value))
  condition('includeCasts', value => tree.setIncludeCasts(value))
}
