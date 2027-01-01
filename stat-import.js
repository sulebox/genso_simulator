'use strict'

// 画像は選択中の端末でのみ開き、比較用の数字を描いたら解放する。
function showStatImport() {
  const jobTree = tree
  showDialog('スクショから読み込む', `
    <p>「武具装備」で「詳細ステータス」を開き、画面全体が写った横向きのスクショを選んでください。</p>
    <div class="shot-picker">
      <button class="outlined" type="button">${icon('photo')}<span>画像を選ぶ</span></button>
      <input type="file" accept="image/*" hidden>
      <small>画像の送信・保存はしません</small>
    </div>
    <p role="status" class="shot-status"></p>
    <div class="shot-review"></div>`, 'shot-dialog')
  const picker = modal.querySelector('.shot-picker')
  const input = picker.querySelector('input')
  const choose = picker.querySelector('button')
  const status = modal.querySelector('.shot-status')
  const review = modal.querySelector('.shot-review')
  const active = () => modal.open && review.isConnected && tree === jobTree
  choose.onclick = () => input.click()
  modal.addEventListener('close', () => {
    review.replaceChildren()
    input.value = ''
  }, { once:true })

  input.onchange = async () => {
    const file = input.files[0]
    if (!file) return
    input.value = ''
    choose.disabled = true
    review.replaceChildren()
    status.textContent = '数字を読み取っています…'
    const url = URL.createObjectURL(file)
    const canvas = document.createElement('canvas')
    try {
      const photo = new Image()
      photo.src = url
      await photo.decode()
      if (!active()) return
      const scale = Math.min(1, 2400 / photo.naturalWidth, 1400 / photo.naturalHeight)
      canvas.width = Math.round(photo.naturalWidth * scale)
      canvas.height = Math.round(photo.naturalHeight * scale)
      const ctx = canvas.getContext('2d')
      ctx.drawImage(photo, 0, 0, canvas.width, canvas.height)
      const result = StatOCR.read(ctx.getImageData(0, 0, canvas.width, canvas.height))
      const count = Object.keys(result).length
      if (!count) {
        status.textContent = '数値を読み取れませんでした。詳細ステータスの数字がはっきり見える画像をお試しください。'
        return
      }
      status.textContent = count + '項目を読み取りました。' + jobTree.job.name + 'に反映する値を確認してください。クリ倍率は最大値を使い、空欄の項目は変更しません。'
      showReview(result, canvas)
    } catch {
      if (active()) status.textContent = '画像を読み込めませんでした。PNGやJPEGのスクショをお試しください。'
    } finally {
      URL.revokeObjectURL(url)
      canvas.width = canvas.height = 0
      choose.disabled = false
      choose.querySelector('span').textContent = '画像を選び直す'
    }
  }

  function showReview(result, canvas) {
    const labels = {attackSpeed:'攻撃速度', castSpeed:'詠唱速度', cooldownSpeed:'クールダウン速度', ...SkillTree.damageLabels}
    const rows = Object.entries(labels).map(([key, label]) => {
      const crit = key.endsWith('Crit')
      const min = crit ? .01 : key === 'castSpeed' ? 51 : key === 'cooldownSpeed' ? 1 : 0
      return `<label class="shot-row">
        <span>${label}</span>
        ${result[key] ? '<canvas aria-hidden="true"></canvas>' : '<small>未検出</small>'}
        <span class="shot-number"><input type="number" data-key="${key}" aria-label="${label}"
          inputmode="${crit ? 'decimal' : 'numeric'}" min="${min}" max="9007199254740991" step="${crit ? 'any' : 1}"
          value="${result[key]?.value ?? ''}" placeholder="変更なし">${crit ? '<b aria-hidden="true">%</b>' : ''}</span>
      </label>`
    }).join('')
    review.innerHTML = `<form>
      <div class="shot-row shot-heading"><span>項目</span><span>元の画像</span><span>反映する値</span></div>
      ${rows}
      <p>画像の攻撃速度は合計です。装備は変わらないので、武器を替えたときは反映後に選び直してください。</p>
      <div class="dialog-actions">
        <button type="button" class="outlined" data-close>キャンセル</button>
        <button class="primary" type="submit">${icon('check')} 反映する</button>
      </div></form>`
    const form = review.querySelector('form')
    const fields = [...form.querySelectorAll('input')]
    form.oninput = () => {
      form.querySelector('[type="submit"]').disabled = fields.every(f => f.value === '')
    }
    for (const field of fields) {
      const entry = result[field.dataset.key]
      if (!entry) continue
      const { x, end, cy, h } = entry.row
      const crop = field.closest('label').querySelector('canvas')
      crop.width = Math.round(Math.max(end - x + h, 5 * h))
      crop.height = Math.round(1.6 * h)
      crop.getContext('2d').drawImage(canvas, Math.round(crop.width - end - h*.5), Math.round(crop.height/2 - cy))
    }
    form.onsubmit = e => {
      e.preventDefault()
      if (!active()) return
      const values = Object.fromEntries(fields.filter(f => f.value !== '').map(f => [f.dataset.key, f.valueAsNumber]))
      if (!jobTree.importStats(values)) {
        status.textContent = '値を確認してください。入力内容はまだ反映されていません。'
        return
      }
      const scroll = content.querySelector('.overview-body').scrollTop
      modal.close()
      render('[data-action="screenshot"]')
      content.querySelector('.overview-body').scrollTop = scroll
      notify(Object.keys(values).length + '項目を反映しました')
    }
  }
}
