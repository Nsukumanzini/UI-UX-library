import { Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { type Room, type Quad, type Work, rooms, wrap } from './collection'
import { get, icon, clamp, reduced } from './ui'

import { renderer, X, Y, focal, step } from './renderer'
const camera = new PerspectiveCamera(50, 1, 1, 10000)
const screen = new Matrix4()
const view = new Matrix4()
function surface(dx = 0, dy = 0, k = 1) {
  return new Matrix4().set(1, 0, 0, -X, 0, -1, 0, Y, 0, 0, 1, -focal, dx, dy, 0, k)
}
type Target = { button: HTMLButtonElement; corners: Vector3[]; index: number; reach: number }

function buildRoom(room: Room, open: (work: Work) => void) {
  const targets: Target[] = []
  const [l, , r] = room.bounds
  const left = surface(1 / (l - X), 0, X / (X - l))
  const right = surface(1 / (r - X), 0, X / (X - r))
  const frame = surface(0, 0, 1.045)
  const [a, c, d, e] = room.canvas

  function hang(index: number, wall: Matrix4, [u, v, v2, s, q, q2]: Quad) {
    // Rectify the artwork between the vertical edges of the photographed frame.
    const h1 = v2 - v,
      h2 = q2 - q,
      ratio = h1 / h2
    const width = index ? 400 : 1500,
      height = index ? 620 : 900
    const rect = new Matrix4().set(
      (s * ratio - u) / width,
      0,
      0,
      u,
      (q * ratio - v) / width,
      h1 / height,
      0,
      v,
      0,
      0,
      1,
      0,
      (ratio - 1) / width,
      0,
      0,
      1,
    )
    const mount = wall.clone().multiply(rect)
    const work = room.works[index]
    const button = document.createElement('button')
    button.className = 'target ' + (index ? 'lateral' : 'main-art')
    button.innerHTML = `<span class="beacon">${icon('plus', 20)}</span><span class="tip">View artwork</span>`
    button.ariaLabel = 'View ' + work.title + ' by ' + work.artist
    button.onclick = () => open(work)
    get('#hits').append(button)
    const corners = [
      [0, 0],
      [width, 0],
      [0, height],
      [width, height],
    ].map(([i, j]) => new Vector3(i, j, 0).applyMatrix4(mount))
    targets.push({ button, corners, index, reach: Math.min(Math.abs(X - u), Math.abs(X - s)) })
  }
  hang(0, frame, [a, c, e, d, c, e])
  hang(1, left, room.left)
  hang(2, right, room.right)
  return targets
}

const mvp = new Matrix4(),
  point = new Vector3()
function hitAreas(targets: Target[], active: boolean, width: number, span: number) {
  if (!active) {
    for (const t of targets) t.button.hidden = true
    return
  }
  for (const { button, corners, index, reach } of targets) {
    let l = Infinity,
      t = Infinity,
      r = -Infinity,
      b = -Infinity
    for (const p of corners) {
      point.copy(p).applyMatrix4(mvp)
      l = Math.min(l, point.x)
      t = Math.min(t, point.y)
      r = Math.max(r, point.x)
      b = Math.max(b, point.y)
    }
    // Use the neutral field of view for side targets so parallax cannot
    // hide a control while the user is reaching for it. Include the frame.
    button.hidden = reach > span / 2 - 3
    if (button.hidden) continue
    let visibleLeft = Math.max(0, l),
      visibleRight = Math.min(width, r)
    if (index === 1) visibleRight = Math.max(visibleRight, visibleLeft + 54)
    if (index === 2) visibleLeft = Math.min(visibleLeft, visibleRight - 54)
    const size = visibleRight - visibleLeft
    const margin = Math.min(48, (r - l) * 0.083, (b - t) * 0.15)
    button.style.cssText = `left:${visibleLeft}px;top:${t}px;width:${size}px;height:${b - t}px;--x:${index ? clamp(size / 2, 27 - visibleLeft, width - visibleLeft - 27) : r - visibleLeft - margin}px;--y:${index ? (b - t) * 0.5 : b - t - margin}px`
  }
}

export function tour(onRoom: (n: number) => void, onWork: (work: Work) => void) {
  const stage = get('#stage')
  const spaces = rooms.map((room) => buildRoom(room, onWork))
  const plaque = get('.plaque')
  const touch = matchMedia('(pointer:coarse)').matches
  const dust = get('#motes')
  if (!touch && !reduced.matches)
    for (let i = 0; i < 18; i++) {
      const mote = document.createElement('i')
      mote.className = 'mote'
      mote.style.cssText = `left:${100 * Math.random()}%;top:${100 * Math.random()}%;animation-duration:${10 + Math.random() * 15}s;animation-delay:-${Math.random() * 22}s`
      dust.append(mote)
    }
  let current = 0,
    target = 0,
    progress = 0,
    intro = reduced.matches ? 0 : 1
  let mx = 0,
    my = 0,
    x = 0,
    y = 0,
    last = 0,
    frame = 0,
    approach = 0,
    zoom = 0
  let aim = 0,
    travel = 0
  let glide: { from: number; start: number; duration: number; initial: number } | null = null
  let drag: {
    id: number
    x: number
    y: number
    from: number
    axis?: 'x' | 'y'
    last: number
    speed: number
    delta: number
  } | null = null
  let blockClick = false
  const wake = () => {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick)
  }
  const scene = renderer(get('#world'), wake)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame)
      frame = 0
      drag = null
      stage.classList.remove('dragging')
      go(current)
    } else wake()
  })
  function tick(now: number) {
    frame = 0
    const dt = clamp((now - last) / 1000, 0.001, 0.05)
    last = now
    const smooth = (n: number, t: number, speed: number) => {
      const d = (t - n) * Math.exp(-dt * speed)
      return reduced.matches || Math.abs(d) < 0.0002 ? t : t - d
    }
    intro = smooth(intro, 0, 3.4)
    x = smooth(x, mx, 4.5)
    y = smooth(y, my, 4.5)
    zoom = smooth(zoom, approach, 7)
    if (reduced.matches) {
      progress = target
      glide = null
    } else if (drag?.axis) progress = target
    else if (glide) {
      // Continuous tangent at release, with a smooth ease into the next viewing position.
      const t = clamp((now - glide.start) / glide.duration, 0, 1)
      const u = 1 - t,
        blend = t * t * (3 - 2 * t)
      progress = glide.from + (target - glide.from) * blend + glide.initial * t * u * u
      if (t >= 1) {
        progress = target
        glide = null
      }
    }
    const w = stage.clientWidth,
      h = stage.clientHeight
    if (!w || !h) return
    const aspect = w / h
    const portrait = clamp((1.28 - aspect) / 0.65, 0, 1)
    // Keep the focal canvas in view across phones, tablets and ultrawides.
    const visibleWidth = clamp(1090 * aspect, 890, 1600)
    const visibleHeight = clamp(visibleWidth / aspect, 830, Math.max(975, (visibleWidth / aspect) * 0.8))
    const fov = (2 * Math.atan(visibleHeight / (2 * focal)) * 180) / Math.PI
    const turning = Math.sin(progress * Math.PI) ** 2
    travel = Math.sin(progress * 2 * Math.PI)
    camera.fov = fov
    camera.aspect = visibleWidth / visibleHeight
    const push = (intro * 56 + zoom * 300) * (1 - portrait * 0.55)
    // A shallow arc carries the eye forward and sideways through the turn.
    // A slight rise at mid-stride follows the camera without head-bob oscillations.
    camera.position.set(
      x * 28 + zoom * aim * 160 + travel * 46,
      -y * 21 + zoom * 30 + turning * 12,
      -push - turning * 76,
    )
    camera.rotation.set(y * 0.008 - turning * 0.01, x * 0.007 - zoom * aim * 0.18, -travel * 0.009, 'YXZ')
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const compact = h < 880 && w <= 760 && (h > 560 || aspect <= 1)
    const sy =
      h * ((compact ? (aspect < 0.65 ? 0.46 : 0.425) : 0.49) - 0.03 * portrait) +
      h * 0.037 * clamp(aspect - 1.78, 0, 1)
    screen.set(w / 2, 0, 0, w / 2, 0, -h / 2, 0, sy, 0, 0, 0, 0, 0, 0, 0, 1)
    view.copy(screen).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse)
    scene.begin(w, h)
    for (let i = 0; i < spaces.length; i++) {
      const offset = wrap(i - progress + 2.5) - 2.5
      if (Math.abs(offset) < 1) {
        mvp.makeRotationY(-offset * step).premultiply(view)
        scene.draw(i, mvp, offset, x * 0.54 + travel, visibleWidth, visibleHeight, sy)
      }
      hitAreas(spaces[i], !drag?.axis && Math.abs(offset) < 0.075 && current === i, w, visibleWidth)
    }
    // Anchor the information to the gilded frame, including the camera parallax.
    const offset = wrap(current - progress + 2.5) - 2.5
    plaque.hidden = !!drag?.axis || Math.abs(offset) > 0.025 || zoom > 0.03
    if (!plaque.hidden) {
      const [left, , right, bottom] = rooms[current].frame
      mvp.makeRotationY(-offset * step).premultiply(view)
      point
        .set((left + right) / 2 - X, Y - bottom, -focal)
        .divideScalar(1.045)
        .applyMatrix4(mvp)
      const cx = clamp(point.x, plaque.offsetWidth / 2 + 8, w - plaque.offsetWidth / 2 - 8)
      plaque.style.left = cx + 'px'
      plaque.style.top = point.y + 'px'
      plaque.style.setProperty('--shine', 40 + x * 35 + '%')
    }
    dust.style.transform = `translate(${-x * 18 - turning * 45}px,${-y * 15}px)`
    if (approach && zoom > 0.97) {
      // The opaque viewer now covers the camera. Nothing needs to be drawn under it.
      zoom = approach
      return
    }
    if (intro || glide || progress !== target || x !== mx || y !== my || zoom !== approach) wake()
  }
  function go(n: number, velocity?: number) {
    const now = performance.now()
    if (glide && velocity === undefined) {
      // Carry the camera's speed into another step when the user keeps scrolling.
      const t = clamp((now - glide.start) / glide.duration, 0, 1)
      velocity =
        ((1 - t) * (6 * t * (target - glide.from) + (1 - 3 * t) * glide.initial) * 1000) / glide.duration
    }
    velocity ??= 0
    const next = wrap(n)
    const around = Math.round(progress)
    target = around + wrap(next - around + 2) - 2
    const distance = target - progress
    const duration = clamp(380 + Math.abs(distance) * 520 - Math.abs(velocity) * 90, 320, 1140)
    glide =
      distance && !reduced.matches
        ? {
            from: progress,
            start: now,
            duration,
            initial:
              Math.sign(distance) *
              clamp((Math.sign(distance) * velocity * duration) / 1000, 0, Math.abs(distance) * 2),
          }
        : null
    if (!glide) progress = target
    scene.prepare(next)
    if (current !== next) {
      current = next
      onRoom(next)
      plaque.hidden = true
    }
    wake()
  }
  function move(direction: number) {
    go(current + direction)
  }
  function start(ev: PointerEvent) {
    if (ev.button || drag || !ev.isPrimary) return
    blockClick = false
    drag = {
      id: ev.pointerId,
      x: ev.clientX,
      y: ev.clientY,
      from: progress,
      last: ev.timeStamp,
      speed: 0,
      delta: 0,
    }
  }
  stage.addEventListener('pointerdown', start)
  plaque.addEventListener('pointerdown', start)
  window.addEventListener('pointermove', (ev) => {
    if (drag) {
      if (drag.id !== ev.pointerId) return
      const dx = drag.x - ev.clientX,
        dy = drag.y - ev.clientY
      if (!drag.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 7) {
        drag.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
        drag.from = progress
        // Safari may have released the pointer already on a system gesture.
        if (!stage.hasPointerCapture(ev.pointerId) && ev.buttons) {
          try {
            stage.setPointerCapture(ev.pointerId)
          } catch {
            drag = null
            return
          }
        }
        stage.classList.add('dragging')
        plaque.hidden = true
        glide = null
      }
      if (!drag.axis) return
      const span = drag.axis === 'x' ? stage.clientWidth : Math.min(stage.clientHeight * 0.66, 560)
      const delta = (drag.axis === 'x' ? dx : dy) / span
      const speed = ((delta - drag.delta) * 1000) / Math.max(8, ev.timeStamp - drag.last)
      drag.speed = drag.speed * 0.52 + clamp(speed, -3, 3) * 0.48
      drag.delta = delta
      drag.last = ev.timeStamp
      target = drag.from + clamp(delta, -1, 1) * (touch ? 0.72 : 0.93)
      mx = my = 0
      wake()
    } else if (ev.pointerType === 'mouse' && !reduced.matches && !document.querySelector('dialog[open]')) {
      mx = (ev.clientX / innerWidth) * 2 - 1
      my = (ev.clientY / innerHeight) * 2 - 1
      wake()
    }
  })
  function release(ev: PointerEvent) {
    if (drag?.id !== ev.pointerId) return
    const gesture = drag
    drag = null
    if (!gesture.axis) return
    blockClick = true
    stage.classList.remove('dragging')
    const velocity = ev.timeStamp - gesture.last < 110 ? gesture.speed : 0
    const flick =
      Math.abs(gesture.delta) > 0.12 || (Math.abs(gesture.delta) > 0.035 && Math.abs(velocity) > 0.55)
    const next =
      flick && ev.type === 'pointerup' ? Math.round(gesture.from) + Math.sign(gesture.delta) : current
    progress = target
    go(next, velocity)
  }
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  stage.addEventListener('lostpointercapture', (e) => {
    if (e.target === stage) release(e)
  })
  function suppressDragClick(ev: MouseEvent) {
    if (blockClick && ev.detail) {
      ev.stopImmediatePropagation()
      blockClick = false
    }
  }
  stage.addEventListener('click', suppressDragClick, true)
  plaque.addEventListener('click', suppressDragClick, true)
  let wheel = 0,
    wheelTime = 0,
    idle = 0,
    direction = 0
  get('#gallery').addEventListener(
    'wheel',
    (ev) => {
      if (ev.ctrlKey || drag) return
      ev.preventDefault()
      const now = performance.now()
      const delta =
        (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY) * (ev.deltaMode ? 35 : 1)
      const paused = now - wheelTime > 180
      const reverse = Math.sign(delta) !== direction
      if (paused || reverse) wheel = 0
      wheelTime = now
      // Ignore trackpad tails, but do not extend the lock on sustained input.
      if (now < idle && !reverse && !paused) return
      if (now < idle + 300 && !paused && !reverse && Math.abs(delta) < 5) return
      direction = Math.sign(delta)
      wheel += delta
      if (Math.abs(wheel) > 40) {
        move(direction)
        idle = now + 760
        wheel = 0
      }
    },
    { passive: false },
  )
  window.addEventListener('resize', wake)
  window.addEventListener('pageshow', wake)
  onRoom(0)
  wake()
  return {
    go,
    move,
    focus: (value: boolean, direction = 0) => {
      if (value) aim = direction
      approach = +value
      mx = my = 0
      wake()
    },
    index: () => current,
  }
}
