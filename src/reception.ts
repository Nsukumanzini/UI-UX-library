import { Matrix4 } from 'three'
import { get, icon, reduced, clamp } from './ui'
import './reception.css'

const ease = (x: number) => {
  const t = clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}

export function reception(step: (power: number) => void) {
  const hall = get('#reception'),
    gallery = get('#gallery'),
    entry = get('#enter-tour')
  const view = get('#lobby-view'),
    floor = get('#lobby-floor'),
    greeting = get('#welcome')
  const doors = [get('#west'), get('#east')]
  entry.insertAdjacentHTML('beforeend', icon('arrow', 22))
  get('#browse').insertAdjacentHTML('afterbegin', icon('grid', 17))
  let active = false,
    leaving = false,
    start = 0,
    frame = 0,
    last = 0,
    foot = 0
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    swipe = 0
  const project = new Matrix4()
  // The floor meets the desk at y=826. Its inverse depth increases toward
  // the camera. Both planes share the same projection along that seam.
  function draw(now: number) {
    frame = 0
    if (!active) return
    const still = reduced.matches
    const dt = Math.min(80, now - last)
    last = now
    const elapsed = Math.max(0, now - start)
    const p = still ? 1 : ease(elapsed / (leaving ? 1450 : 2350))
    const open = leaving || still ? 1 : ease((elapsed - 75) / 1650)
    const motion = Math.sin(Math.PI * p)
    const pace = p * (leaving ? 3 : 4)
    if (Math.floor(pace) > foot && !still) {
      step(0.78)
      foot = Math.floor(pace)
    }
    const smooth = 1 - Math.exp(-dt / 155)
    x += (tx - x) * smooth
    y += (ty - y) * smooth
    const w = hall.clientWidth,
      h = hall.clientHeight
    const scale = Math.max(w / 1672, h / 941) * 1.028
    const approach = leaving ? 0.084 + 0.41 * p : 0.084 * p
    const look = leaving ? p * 399 : 0
    const dx = look + x * 10 + motion * Math.sin(pace * Math.PI) * 3
    const dy = y * 6 + motion * Math.sin(pace * Math.PI * 2) * 2 - (leaving ? p * 58 : 0)
    // Project two textured surfaces with one camera, including lateral head movement.
    for (const [plane, slope] of [
      [view, 0],
      [floor, 1 / 550],
    ] as const) {
      const q = 1 - 826 * slope
      const f = scale
      const z = 1 - approach * q
      project.set(
        f,
        -f * dx * slope - w * 0.5 * approach * slope,
        0,
        w * 0.5 * z - f * (836 + dx * q),
        0,
        f * (1 - dy * slope) - h * 0.5 * approach * slope,
        0,
        h * 0.5 * z - f * (470.5 + dy * q),
        0,
        0,
        1,
        0,
        0,
        -approach * slope,
        0,
        z,
      )
      plane.style.transform = 'matrix3d(' + project.elements.join(',') + ')'
    }
    doors.forEach((door, i) => {
      door.hidden = open >= 1
      if (open < 1)
        door.style.transform = 'translateZ(' + p * 190 + 'px) rotateY(' + (i ? -1 : 1) * open * 106 + 'deg)'
    })
    greeting.style.opacity = String(leaving ? 1 - ease(p * 4) : ease((p - 0.53) / 0.41))
    greeting.style.transform = 'translateY(' + (leaving ? 0 : (1 - p) * 28) + 'px)'
    hall.style.opacity = String(leaving ? 1 - ease((p - 0.49) / 0.51) : 1)
    if (leaving && p === 1) {
      hide()
      return
    }
    if (p < 1 || Math.abs(tx - x) + Math.abs(ty - y) > 0.003) wake()
  }
  function wake() {
    if (!frame && active) frame = requestAnimationFrame(draw)
  }
  function mode(home: boolean) {
    active = home
    hall.hidden = !home
    gallery.classList.toggle('at-desk', home)
    get('#stage').inert = home
    get('header .wordmark').setAttribute('aria-label', home ? '4Ever Yung home' : 'Aurelle home')
    const nav = get('nav [data-action=gallery]')
    if (home) nav.removeAttribute('aria-current')
    else nav.setAttribute('aria-current', 'page')
  }
  function hide() {
    mode(false)
    leaving = false
    if (frame) cancelAnimationFrame(frame)
    frame = 0
  }
  function show() {
    mode(true)
    leaving = false
    x = y = tx = ty = foot = 0
    start = last = performance.now()
    wake()
  }
  function enter() {
    if (!active || leaving) return
    leaving = true
    foot = tx = ty = 0
    start = last = performance.now()
    wake()
  }
  // Adapt the MuseumStage pointer tilt and gesture thresholds to a walk forward.
  hall.onpointermove = (e) => {
    if (e.pointerType !== 'mouse' || reduced.matches || leaving) return
    const b = hall.getBoundingClientRect()
    tx = ((e.clientX - b.left) / b.width) * 2 - 1
    ty = ((e.clientY - b.top) / b.height) * 2 - 1
    wake()
  }
  hall.onpointerleave = () => {
    tx = ty = 0
    wake()
  }
  hall.onpointerdown = (e) => {
    swipe = e.clientY
  }
  hall.onpointerup = (e) => {
    if (swipe - e.clientY > 28) enter()
  }
  hall.onwheel = (e) => {
    if (e.deltaY > 6 && !e.ctrlKey) enter()
  }
  window.addEventListener('resize', wake)
  reduced.addEventListener?.('change', wake)
  entry.onclick = enter
  show()
  if (location.hash === '#gallery') hide()
  return { show, hide, enter, active: () => active }
}
