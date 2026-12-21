// マップの座標系は 1000 × 800。線とボタンは常に同じ変換を使う。
function createMap(viewport, select, change) {
  const world = viewport.querySelector('#world')
  const links = viewport.querySelector('#links')
  const nodes = viewport.querySelector('#nodes')
  const zoomLabel = document.querySelector('#zoomLabel')
  const minus = document.querySelector('#minus'), plus = document.querySelector('#plus')
  const compact = matchMedia('(max-width: 820px), (max-width: 1000px) and (max-height: 540px)')
  let width, height, narrow, scale = 1, x = 0, y = 0
  let tree, fitOnResize = true
  const buttons = new Map(), edges = new Map(), controls = new Map()
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

  function build(model) {
    tree = model
    nodes.replaceChildren()
    links.replaceChildren()
    buttons.clear()
    edges.clear()
    controls.clear()
    for (const n of [model.job.root, ...model.nodes]) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'node ' + (n.stat ? 'stat ' : '') + (n.inherited ? 'inherited' : '')
      if (tree.shareable(n)) btn.classList.add('shareable')
      btn.dataset.node = n.id
      btn.innerHTML = `<span class="circle">
        ${art(n)}<span class="lock">${icon('lock')}</span>
        ${n.max > 1 ? '<span class="levels">' + '<i></i>'.repeat(n.max) + '</span>' : ''}
        </span><span class="caption"></span>`
      btn.addEventListener('click', () => select(n.id))
      btn.addEventListener('focus', () => {
        if (btn.matches(':focus-visible')) reveal(n)
      })
      nodes.append(btn)
      buttons.set(n.id, btn)
      if (!n.parent) continue
      // アイコンは閲覧専用。操作ボタンは兄弟要素にして位置とフォーカスを保つ。
      const stepper = document.createElement('div')
      stepper.className = 'stepper' + (n.stat ? ' stat' : '')
      stepper.dataset.for = n.id
      stepper.setAttribute('role', 'group')
      stepper.innerHTML = `<button type="button" data-action="raise">${icon('up')}</button>
        <button type="button" data-action="lower">${icon('down')}</button>`
      const [up, down] = stepper.children
      up.onclick = () => change(n, 1)
      down.onclick = () => change(n, -1)
      stepper.addEventListener('focusin', e => {
        if (e.target.matches(':focus-visible')) reveal(n, true)
      })
      controls.set(n.id, {stepper, up, down})
      nodes.append(stepper)
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'g')
      links.append(line)
      edges.set(n.id, line)
    }
    size()
  }

  function position(n) {
    const coords = narrow && tree.job.narrow?.[n.id]
    return coords ? { x: coords[0], y: coords[1] } : n
  }

  function arrange() {
    if (!tree) return
    const left = narrow ? tree.job.narrowLeftControls : tree.job.leftControls
    for (const [id, btn] of buttons) {
      const node = tree.byId.get(id)
      const n = position(node)
      btn.style.left = n.x / 10 + '%'
      btn.style.top = n.y / 8 + '%'
      if (!node.parent) continue
      const { stepper } = controls.get(id)
      stepper.classList.toggle('to-left', !!left?.includes(id))
      stepper.style.left = btn.style.left
      stepper.style.top = btn.style.top
      const p = position(tree.byId.get(node.parent))
      const line = edges.get(id)
      const pos = `x1="${p.x}" y1="${p.y}" x2="${n.x}" y2="${n.y}"`
      line.innerHTML = `<line ${pos}/>`
    }
  }

  function update(selected) {
    const path = new Set(selected ? tree.path(selected) : [])
    for (const [id, btn] of buttons) {
      const n = tree.byId.get(id)
      const lv = tree.level(n), status = tree.status(n)
      const label = n.finalName && lv === n.max ? n.finalName : n.name
      const isRoot = n === tree.job.root
      const selectedHere = n === selected
      btn.dataset.state = status
      btn.setAttribute('aria-pressed', String(isRoot ? !selected : selectedHere))
      const info = isRoot ? '起点・職業情報' : stateNames[status] + (n.max > 1 && lv ? ' Lv.' + lv : '')
      const share = tree.shareable(n) ? ' · 選択継承可（Lv.1）' : ''
      btn.setAttribute('aria-label', label + ' ' + info + share)
      btn.title = label + ' · ' + info + share
      btn.classList.toggle('chosen', selectedHere)
      btn.classList.toggle('on-path', path.has(n))
      btn.classList.toggle('full', !isRoot && lv === n.max)
      btn.querySelector('.caption').textContent = label
      btn.classList.toggle('long-name', label.length >= 9)
      btn.querySelectorAll('.levels i').forEach((el, i) => el.classList.toggle('filled', i < lv))
      if (!isRoot) {
        const { stepper, up, down } = controls.get(id)
        stepper.hidden = status === 'locked'
        stepper.dataset.state = status
        stepper.setAttribute('aria-label', label + (n.stat ? '' : ' Lv.' + lv))
        const plan = tree.raisePlan(n)
        up.disabled = !plan
        btn.dataset.cost = plan?.via.length ? plan.cost + ' SP' : ''
        down.disabled = lv === 0
        const raise = !lv ? '解放' : lv === n.max ? '最大レベル' : 'Lv.' + (lv + 1) + 'に上げる'
        const lower = lv > 1 ? 'Lv.' + (lv - 1) + 'に下げる'
          : lv && !tree.canLower(n) ? '先のマスも含めて解除' : '解放を解除'
        up.title = label + ' ｜ ' + (plan?.via.length ? unlockHint(plan) : raise)
        down.title = label + ' ｜ ' + lower
        up.setAttribute('aria-label', up.title)
        down.setAttribute('aria-label', down.title)
        const line = edges.get(n.id)
        line.dataset.state = status
        line.classList.toggle('on-path', path.has(n))
      }
    }
  }

  function paint() {
    const margin = compact.matches ? 45 : 75
    const limitX = Math.max(0, (width * scale - viewport.clientWidth) / 2) + margin * scale
    const limitY = Math.max(0, (height * scale - viewport.clientHeight) / 2) + margin * scale
    x = clamp(x, -limitX, limitX)
    y = clamp(y, -limitY, limitY)
    world.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`
    zoomLabel.textContent = Math.round(100 * scale) + '%'
    minus.disabled = scale <= Math.min(.5, fitScale())
    plus.disabled = scale >= 2.5
  }

  function size() {
    if (!tree) return
    const w = viewport.clientWidth, h = viewport.clientHeight
    if (!w || !h) return
    // 幅の狭い端末では、レベル名や上下ボタンが重ならないサイズで配置してから全体を縮小する。
    narrow = compact.matches && w < 500
    const minWidth = narrow ? (tree.job.minNarrowWidth || 360) : (tree.job.minWidth || (compact.matches ? 680 : 620))
    width = Math.max(minWidth, Math.min(w, h * (compact.matches ? 2 : 1.52)))
    height = Math.max(narrow ? width * (tree.job.narrowRatio || 1.34) : (tree.job.minHeight || 510), Math.min(h, width * (compact.matches ? 1.74 : 1.2)))
    arrange()
    if (fitOnResize) scale = fitScale()
    world.style.width = width + 'px'
    world.style.height = height + 'px'
    const unit = compact.matches ? Math.min(width / 604, height / 845, .9) : Math.min(width / 910, height / 748, 1.3)
    world.style.setProperty('--u', unit)
    world.style.setProperty('--label', clamp(unit * (compact.matches ? 14.8 : 15.4), compact.matches ? 10.2 : 12, 17) + 'px')
    paint()
  }

  function fitScale() {
    return Math.min(viewport.clientWidth / width, viewport.clientHeight / height, 1)
  }

  function home(fit = false) {
    fitOnResize = fit
    scale = fit ? fitScale() : 1
    x = y = 0
    paint()
  }

  function reveal(node, withControls = false) {
    const n = position(node)
    const dx = (n.x / 1000 - .5) * width * scale
    const dy = (n.y / 800 - .5) * height * scale
    const halfW = viewport.clientWidth / 2, halfH = viewport.clientHeight / 2
    if (Math.abs(x + dx) > halfW - (withControls ? 75 : 32) * scale || Math.abs(y + dy) > halfH - 25 * scale) {
      x = -dx
      y = -dy
      paint()
    }
  }

  function zoom(newScale, dx = 0, dy = 0) {
    fitOnResize = false
    const next = clamp(newScale, Math.min(.5, fitScale()), 2.5)
    x = dx + (x - dx) * next / scale
    y = dy + (y - dy) * next / scale
    scale = next
    paint()
  }
  minus.onclick = () => zoom(scale - .15)
  plus.onclick = () => zoom(scale + .15)
  zoomLabel.onclick = () => home()
  document.querySelector('#fit').onclick = () => home(true)
  viewport.addEventListener('wheel', e => {
    e.preventDefault()
    const r = viewport.getBoundingClientRect()
    zoom(scale * Math.exp(-e.deltaY * (e.deltaMode === 1 ? .045 : .0018)),
      e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2)
  }, { passive: false })

  const pointers = new Map()
  let dragged = false, origin
  function gesture() {
    const [a, b = a] = pointers.values()
    const r = viewport.getBoundingClientRect()
    return {
      cx: (a.clientX + b.clientX - r.width) / 2 - r.left,
      cy: (a.clientY + b.clientY - r.height) / 2 - r.top,
      distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
    }
  }
  viewport.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    if (!pointers.size) dragged = false
    e.target.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
    origin = gesture()
    if (pointers.size > 1) dragged = true
  })
  viewport.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, e)
    const next = gesture()
    const dx = next.cx - origin.cx, dy = next.cy - origin.cy
    if (!dragged && Math.hypot(dx, dy) < 5) return
    dragged = true
    viewport.classList.add('moving')
    x += dx
    y += dy
    zoom(scale * next.distance / origin.distance, next.cx, next.cy)
    origin = next
  })
  function end(e) {
    pointers.delete(e.pointerId)
    if (pointers.size) origin = gesture()
    else viewport.classList.remove('moving')
  }
  viewport.addEventListener('pointerup', end)
  viewport.addEventListener('pointercancel', end)
  viewport.addEventListener('click', e => {
    if (dragged && e.detail) e.stopPropagation()
    else if (!e.target.closest('.node,.stepper')) select(null)
  }, true)
  new ResizeObserver(size).observe(viewport)
  size()
  return { build, update, home, reveal, compact }
}
