'use strict'

function costumeSummary(report) {
  if (!tree.costumes.length) return ''
  return `<button class="costume-link" data-costume-open>${icon('jewel')} オシャレ ${tree.costumes.length}種
    <span>${report.baseDps.toFixed(1)} → <b>${report.combinedDps.toFixed(1)}</b></span>
    <strong>${difference(report.combinedDps, report.baseDps)} DPS</strong>${icon('right')}</button>`
}

function costumeCard(n) {
  const d = tree.details(n, 1)
  const {normal, critical, missing} = tree.damage(d)
  const power = n.magicPower ? '物理' + (d.power - d.magicPower) + '＋魔法' + d.magicPower : (n.maxHits ? '最大 ' : '') +
    (d.hits === 1 ? d.power : d.power / d.hits + '×' + d.hits)
  const damage = missing ? `職業画面で${missing.join('・')}を入力すると与ダメージを表示します。` :
    `通常時 <b>${damageText(normal)}</b>　クリ時期待値 <b>${damageText(critical)}</b>`
  return `<article class="costume-card">
    <button type="button" data-costume="${n.id}" aria-label="${n.item}　${n.name}">
      <span class="costume-pick">${icon('plus')}${icon('check')}</span>
      <span class="costume-name"><small>${n.item}</small><b>${n.name}</b></span>
      <span class="costume-delta"></span>
      <span class="costume-facts"><span><em>${n.type}</em> ${n.magicPower ? '' : '威力'}${power}</span>
        <span>${d.cast ? '詠唱' + seconds(d.cast) + '秒' : '無詠唱'}</span><span>再使用${seconds(d.cooldown)}秒</span></span>
    </button>
    <details>
      <summary><span>${n.element}属性 · MP ${n.mp}</span> 効果・与ダメージ ${icon('down')}</summary>
      ${n.effect ? `<p>${n.effect}</p>` : ''}
      ${n.delayed ? '<p>10秒ごとに威力15の継続ダメージが6回。与ダメージには全6回を含みます。</p>' : ''}
      <p>基本詠唱 ${n.cast}秒 ／ 再使用 ${n.cooldown}秒　単体DPS ${SkillTree.perSecond(d).toFixed(1)}（補正前）</p>
      <p class="costume-rate"></p><p>${damage}</p>
    </details>
  </article>`
}

function showCostumes() {
  const setting = (key, label, options, format = v => v + '秒') => `<label>${label}
    <select name="${key}">${options.map(v => `<option value="${v}" ${tree[key] === v ? 'selected' : ''}>${format(v)}</option>`).join('')}</select></label>`
  showDialog('オシャレスキル', `
    <div class="costume-head">
      <div class="costume-intro"><strong>右手 SR</strong> 持ち替え用に複数選択できます</div>
      <div class="costume-result" aria-live="polite"></div>
      <div class="costume-interval">
        ${setting('costumeInterval','使用間隔',RightHand.intervals, v => v ? v + '秒' : '制限なし')}
        <output aria-live="polite"></output>
      </div>
      <div class="costume-budget"><span></span><button aria-controls="costumeSettings" aria-expanded="false">計算設定 ${icon('down')}</button></div>
      <div class="costume-track"><i></i></div>
    </div>
    <div class="costume-scroll">
      <div id="costumeSettings" hidden>
        <div>${setting('actionTime','最短の操作時間',RightHand.actionTimes)}${setting('swapTime','持ち替え時間',RightHand.swapTimes)}</div>
        <p>使用間隔は全装備で共通です。10秒なら合計で毎分6回まで。「制限なし」でも各装備の再使用時間とスキル回しの空き時間を考慮します。</p>
        <p>職業・継承の攻撃を優先し、時間と回数の範囲でDPSが最も増える組み合わせを選びます。連発技があれば、同じ時間に撃てた威力を引きます。</p>
        <p>最短操作と持ち替えは仮に各1秒です。持ち替えない場合は0秒にできます。1回の所要時間は詠唱と最短の操作時間の長い方です。オシャレには毎回、持ち替え時間を足します。各装備の詠唱＋再使用より短い間隔では使いません。</p>
        <p>敵1体への威力を基にした長期平均です。隙間の長さや発動順は再現しません。通常攻撃は継続し、継続ダメージや追加効果はDPSに含めません。神閃夜光蟲は最大5撃で計算します。</p>
      </div>
      <div class="costume-filters" role="group" aria-label="攻撃の種類">
        ${['すべて','物理','魔法','選択中'].map((v,i) => `<button data-kind="${v}" aria-pressed="${i===0}">${v}</button>`).join('')}
        <button class="costume-clear">全解除</button>
      </div>
      <div class="costume-list">${RightHand.skills.map(costumeCard).join('')}</div>
      <p class="costume-empty" hidden>「すべて」から使いたい装備を選んでください。</p>
    </div>`, 'costume-dialog')
  const scroller = $('.costume-scroll')
  const settings = $('#costumeSettings')
  const settingsButton = $('.costume-budget button')
  const cards = [...modal.querySelectorAll('.costume-card')]
  const clear = $('.costume-clear')
  const filters = [...modal.querySelectorAll('[data-kind]')]
  let filter = 'すべて'

  function update() {
    const build = tree.snapshot()
    const {costume, bestCast, baseDps, combinedDps} = tree.dps()
    const {available, used, rate, rateLimit} = costume
    $('.costume-result').innerHTML = `<span>オシャレ前<b>${baseDps.toFixed(1)}</b></span>${icon('right')}
      <span>${tree.job.name}DPS<b>${combinedDps.toFixed(1)}</b></span>
      <span>増加DPS<b>${difference(combinedDps,baseDps)}</b></span>`
    const perMinute = r => Number((r * 60).toFixed(2))
    const limit = Number.isFinite(rateLimit) ? ' / ' + perMinute(rateLimit) : ''
    $('.costume-interval output').innerHTML = `毎分 <b>${perMinute(rate)}</b>${limit} 回`
    const label = bestCast ? '連発と入れ替え' : '待ち時間を使用'
    $('.costume-budget span').textContent = label + '　' + (used * 60).toFixed(1) + ' / ' + (available * 60).toFixed(1) + '秒/分'
    $('.costume-track i').style.width = (available ? used / available * 100 : 0) + '%'
    clear.disabled = !tree.costumes.length
    for (const button of filters) {
      button.setAttribute('aria-pressed', button.dataset.kind === filter)
      if (button.dataset.kind === '選択中') button.textContent = '選択中 ' + tree.costumes.length
    }
    cards.forEach((card, i) => {
      const n = RightHand.skills[i]
      const selected = tree.costumes.includes(n.id)
      card.hidden = filter === '選択中' ? !selected : filter !== 'すべて' && n.type !== filter && n.type !== '複合'
      if (card.hidden) return
      // 未選択の差分も、追加後に全装備を再配分して求める。
      const trial = selected ? costume : tree.dpsForBuild({...build, costumes:[...tree.costumes,n.id]}).costume
      const row = trial.rows.find(r => r.node === n)
      const delta = selected ? difference(row.contribution, 0) : difference(trial.gain, costume.gain)
      card.querySelector('button').setAttribute('aria-pressed', selected)
      card.querySelector('.costume-delta').innerHTML = `<small>${selected ? '寄与DPS' : '追加で'}</small><b>${delta}</b>`
      const atLimit = trial.rate >= trial.rateLimit - 1e-10
      const usage = row.rate > 1e-10 ? `約${perMinute(row.rate)}回/分` :
        row.net <= 0 ? '連発の方が同等以上のため見送り' :
        atLimit ? '使用間隔の上限に達したため見送り' : '空き時間がないため見送り'
      card.querySelector('.costume-rate').textContent = (selected ? '使用目安' : '追加した場合') + '　' + usage +
        (bestCast ? '（' + bestCast.name + 'と比較）' : '')
    })
    $('.costume-empty').hidden = cards.some(c => !c.hidden)
  }

  function apply(changes) {
    if (tree.apply({...tree.snapshot(), ...changes})) {
      update()
      renderMetrics(tree.dps())
    }
  }
  settingsButton.onclick = () => {
    settings.hidden = !settings.hidden
    settingsButton.setAttribute('aria-expanded', !settings.hidden)
    scroller.scrollTop = 0
  }
  const changeTime = e => apply({[e.target.name]:Number(e.target.value)})
  $('.costume-interval select').onchange = changeTime
  settings.onchange = changeTime
  for (const button of filters) button.onclick = () => {
    filter = button.dataset.kind
    update()
    scroller.scrollTop = 0
  }
  clear.onclick = () => apply({costumes:[]})
  $('.costume-list').onclick = e => {
    const button = e.target.closest('[data-costume]')
    if (!button) return
    const id = button.dataset.costume
    const costumes = tree.costumes.includes(id) ? tree.costumes.filter(v => v !== id) : [...tree.costumes, id]
    apply({costumes})
  }
  modal.addEventListener('close', () => {
    const scroll = content.querySelector('.detail-scroll, .overview-body').scrollTop
    render()
    content.querySelector('.detail-scroll, .overview-body').scrollTop = scroll
    if (!compact.matches) content.querySelector('[data-action="costume"]')?.focus({preventScroll:true})
  }, { once:true })
  update()
}
