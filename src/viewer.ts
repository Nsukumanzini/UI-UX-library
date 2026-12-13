import { type Work, rooms, roomOf, works, num, wrap } from './collection'
import { icon, previous, get, clamp, reduced } from './ui'
import { favorite } from './panels'

export function setupViewer(visit: (work: Work) => void, focus: (on: boolean) => void) {
  const dialog = get<HTMLDialogElement>('#viewer')
  const compact = matchMedia('(pointer:coarse), (max-width:900px)').matches
  let sequence: Work[] = works,
    pos = 0,
    zoomed = false
  let scale = 1,
    x = 0,
    y = 0
  const touches = new Map<number, { x: number; y: number }>()
  dialog.innerHTML = `
    <button class="circle viewer-close" aria-label="Close artwork">${icon('close')}</button>
    <div class="detail">
      <button id="inspect" aria-label="Zoom in on artwork">
        <img class="reproduction" alt="">
        <span class="pill">${icon('zoom', 20)} Zoom</span>
      </button>
      <aside class="glass" aria-labelledby="art-title">
        <div class="label" aria-live="polite"></div>
        <div class="art-navigation">
          <button class="circle" id="prev-work" aria-label="Previous artwork">${previous()}</button>
          <span></span>
          <button class="circle" id="next-work" aria-label="Next artwork">${icon('arrow', 24)}</button>
        </div>
      </aside>
    </div>
    <div id="lightbox" hidden>
      <div id="pan"><img alt="" draggable="false"></div>
      <button class="circle leave-zoom" aria-label="Exit zoom">${icon('close')}</button>
      <div class="scale-tools">
        <button aria-label="Zoom out" id="less">${icon('minus', 19)}</button>
        <button id="fit" title="Fit to window" aria-label="Fit to window"></button>
        <button aria-label="Zoom in" id="more">${icon('plus', 19)}</button>
      </div>
    </div>`
  const details = get('.detail'),
    box = get('#lightbox'),
    surface = get('#pan')
  const image = get<HTMLImageElement>('#pan img')
  const reproduction = get<HTMLImageElement>('.reproduction')
  const close = get('.viewer-close')
  const label = get('.label', dialog)
  const fit = get('#fit')
  const less = get<HTMLButtonElement>('#less'),
    more = get<HTMLButtonElement>('#more')
  const card = get('.detail aside')
  card.onpointermove = (e) => {
    if (reduced.matches || e.pointerType !== 'mouse') return
    const bounds = card.getBoundingClientRect()
    card.style.setProperty('--shine', (100 * (e.clientX - bounds.left)) / bounds.width + '%')
  }
  let photo = ''
  function showPhoto(w: Work, id: string) {
    photo = id
    details.style.setProperty('--reflection', `url(/tones/${id}.webp)`)
    reproduction.alt = id === w.id ? w.title : 'Percy Mathebula holding the group portrait'
    reproduction.style.backgroundImage = `url(/catalog/${id}.webp)`
    reproduction.src = '/thumbs/' + id + '.webp'
    if (w.alternate) get('#switch-photo').textContent = id === w.id ? 'View with artist' : 'View portrait'
  }
  function update() {
    const w = sequence[pos]
    const room = roomOf(w)
    label.innerHTML = `
      <div class="identity"><div class="detail-tools">
        <button id="location">${icon('grid', 15)} ${rooms[room].name}</button>${favorite(w)}
      </div>
      <h2 id="art-title">${w.title}</h2>
      <p class="byline">${w.artist} · ${w.date}${w.preview ? ' (sample year)' : ''}</p>
      ${w.alternate ? '<button class="pill" id="switch-photo">View with artist</button>' : ''}</div>
      <div class="description"><p class="note">${w.note}</p>
      <div class="meta">${w.medium} · ${w.series}<br>
      <strong>${w.preview ? 'Sample price' : 'Price'} · R${w.price.toLocaleString('en-US').replaceAll(',', ' ')}</strong>
      ${w.preview ? '<small>Preview details · Subject to artist confirmation</small>' : ''}</div></div>`
    get('#location').onclick = () => {
      dialog.close()
      get<HTMLDialogElement>('#panel').close()
      visit(w)
    }
    showPhoto(w, w.id)
    if (w.alternate)
      get('#switch-photo').onclick = () => showPhoto(w, photo === w.id && w.alternate ? w.alternate : w.id)
    get('.art-navigation span').textContent = num(pos + 1) + ' / ' + num(sequence.length)
    get('.art-navigation').hidden = sequence.length === 1
    if (!reduced.matches)
      for (const el of [label, reproduction]) {
        el.animate(
          [
            { opacity: 0, transform: 'translateY(9px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 400, easing: 'ease-out' },
        )
      }
    dialog.scrollTop = 0
  }
  function move(n: number) {
    pos = wrap(pos + n, sequence.length)
    update()
  }
  function paint() {
    const limitX = Math.max(0, (image.width * scale - surface.clientWidth) / 2)
    const limitY = Math.max(0, (image.height * scale - surface.clientHeight) / 2)
    x = clamp(x, -limitX, limitX)
    y = clamp(y, -limitY, limitY)
    image.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`
    surface.style.cursor = touches.size ? 'grabbing' : scale > 1 ? 'grab' : 'zoom-in'
    fit.textContent = Math.round(scale * 100) + '%'
    less.disabled = scale <= 1
    more.disabled = scale >= 6
  }
  function magnify(value: number, cx = innerWidth / 2, cy = innerHeight / 2) {
    const next = clamp(value, 1, 6)
    x += (1 - next / scale) * (cx - innerWidth / 2 - x)
    y += (1 - next / scale) * (cy - innerHeight / 2 - y)
    scale = next
    paint()
  }
  function zoom(state: boolean) {
    zoomed = state
    touches.clear()
    box.hidden = !state
    close.hidden = state
    details.hidden = state
    if (state) {
      image.src = (compact ? '/zoom/' : '/art/') + photo + '.webp'
      image.alt = reproduction.alt
      scale = 1
      x = y = 0
      get('.leave-zoom').focus()
      magnify(1.55)
    } else {
      image.removeAttribute('src')
      if (dialog.open) get('#inspect').focus({ preventScroll: true })
    }
  }
  window.addEventListener('resize', () => {
    if (zoomed) paint()
  })
  image.onload = () => {
    if (zoomed) paint()
  }
  image.onerror = () => {
    if (zoomed && image.src !== reproduction.src) image.src = reproduction.src
  }
  surface.onwheel = (e) => {
    e.preventDefault()
    magnify(scale * Math.exp(-e.deltaY * (e.deltaMode ? 0.04 : 0.0016)), e.clientX, e.clientY)
  }
  let dragged = false
  surface.onpointerdown = (e) => {
    if (e.button) return
    dragged = touches.size > 0
    surface.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  surface.onpointermove = (e) => {
    const prev = touches.get(e.pointerId)
    if (!prev) return
    const dx = e.clientX - prev.x,
      dy = e.clientY - prev.y
    if (!dragged && Math.hypot(dx, dy) < 4) return
    dragged = true
    if (touches.size === 2) {
      const [other] = [...touches.values()].filter((pt) => pt !== prev)
      const d1 = Math.hypot(other.x - prev.x, other.y - prev.y)
      const d2 = Math.hypot(other.x - e.clientX, other.y - e.clientY)
      if (d1 > 0) magnify((scale * d2) / d1, (other.x + e.clientX) / 2, (other.y + e.clientY) / 2)
    } else {
      x += dx
      y += dy
      paint()
    }
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  surface.onpointerup = surface.onpointercancel = (e: PointerEvent) => {
    if (!dragged && e.type === 'pointerup' && touches.has(e.pointerId))
      magnify(scale >= 3 ? 1 : scale * 1.6, e.clientX, e.clientY)
    touches.delete(e.pointerId)
    paint()
  }
  fit.onclick = () => magnify(1)
  less.onclick = () => magnify(scale / 1.3)
  more.onclick = () => magnify(scale * 1.3)
  get('.leave-zoom').onclick = () => zoom(false)
  get('#inspect').onclick = () => zoom(true)
  get('#prev-work').onclick = () => move(-1)
  get('#next-work').onclick = () => move(1)
  close.onclick = () => dialog.close()
  dialog.oncancel = (e) => {
    if (zoomed) {
      e.preventDefault()
      zoom(false)
    }
  }
  dialog.onclose = () => {
    if (dialog.open) return
    zoom(false)
    reproduction.removeAttribute('src')
    reproduction.style.removeProperty('background-image')
    details.style.removeProperty('--reflection')
    focus(false)
  }
  dialog.onkeydown = (e) => {
    if (zoomed) {
      switch (e.key) {
        case '+':
        case '=':
          magnify(scale * 1.3)
          break
        case '-':
          magnify(scale / 1.3)
          break
        case '0':
          magnify(1)
          break
        case 'ArrowLeft':
          x += 90
          break
        case 'ArrowRight':
          x -= 90
          break
        case 'ArrowUp':
          y += 90
          break
        case 'ArrowDown':
          y -= 90
          break
        default:
          return
      }
      e.preventDefault()
      paint()
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      move(e.key === 'ArrowLeft' ? -1 : 1)
    }
  }
  return (w: Work, all = works) => {
    sequence = all
    pos = sequence.indexOf(w)
    const direct = !get<HTMLDialogElement>('#panel').open
    if (direct) focus(true)
    dialog.classList.toggle('approach', direct)
    update()
    dialog.showModal()
    close.focus()
  }
}
