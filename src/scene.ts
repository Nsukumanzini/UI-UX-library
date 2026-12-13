import { Matrix4, Vector3 } from 'three'
import { works, wrap, type Work } from './collection'
import { get, icon, clamp, reduced } from './ui'
import { renderer } from './renderer'
import { halls } from './architecture'
import { camera, position, fit } from './walk'

const count = works.length,
  view = new Matrix4(),
  point = new Vector3()
function targets(open: (work: Work) => void) {
  return works.map((work) => {
    const button = document.createElement('button')
    button.hidden = true
    button.innerHTML = `<span class="beacon">${icon('plus', 20)}</span><span class="tip">View artwork</span>`
    button.ariaLabel = 'View ' + work.title + ' by ' + work.artist
    button.onclick = () => open(work)
    get('#hits').append(button)
    return button
  })
}
function place(button: HTMLButtonElement, corners: Vector3[], w: number, h: number, main: boolean) {
  let l = Infinity,
    t = Infinity,
    r = -Infinity,
    b = -Infinity
  for (const p of corners) {
    point.copy(p).applyMatrix4(view)
    const x = ((point.x + 1) * w) / 2,
      y = ((1 - point.y) * h) / 2
    l = Math.min(l, x)
    t = Math.min(t, y)
    r = Math.max(r, x)
    b = Math.max(b, y)
  }
  l = Math.max(l, 0)
  r = Math.min(r, w)
  if (r - l < 20 || b - t < 10) {
    button.hidden = true
    return
  }
  button.className = 'target ' + (main ? 'main-art' : 'lateral')
  const width = r - l,
    height = b - t,
    margin = clamp(Math.min(width * 0.1, height * 0.16), 20, 48)
  button.style.cssText = `left:${l}px;top:${t}px;width:${width}px;height:${height}px;--x:${main ? width - margin : clamp(width / 2, 27 - l, w - l - 27)}px;--y:${main ? height - margin : height / 2}px`
  button.hidden = false
}
export function tour(
  onStop: (n: number) => void,
  onWork: (work: Work) => void,
  onStep: (power: number) => void,
) {
  const stage = get('#stage'),
    plaque = get('.plaque'),
    buttons = targets(onWork)
  const touch = matchMedia('(pointer:coarse)').matches
  const dust = get('#motes')
  if (!touch && !reduced.matches)
    for (let i = 0; i < 18; i++) {
      const mote = document.createElement('i')
      mote.className = 'mote'
      mote.style.cssText = `left:${100 * Math.random()}%;top:${100 * Math.random()}%;animation-duration:${10 + Math.random() * 15}s;animation-delay:-${Math.random() * 22}s`
      dust.append(mote)
    }
  let arrival = 0,
    current = 0,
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
      if (!drag?.axis) progress = target
      glide = null
    } else if (drag?.axis) progress = smooth(progress, target, 14)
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
    const shown = wrap(Math.round(progress), count)
    if (shown !== showing && !drag?.axis) {
      showing = shown
      onStop(shown)
    }
    const w = stage.clientWidth,
      h = stage.clientHeight
    if (!w || !h) return
    const { i, s, sy, pace } = position(progress, w, h, x, y, intro, zoom, reduced.matches, arrival)
    const room = halls[i],
      mount = room.mounts[s]
    if (
      glide &&
      !reduced.matches &&
      lastStride >= 0 &&
      Math.abs(Math.floor(pace) - Math.floor(lastStride)) === 1
    )
      onStep(Math.min(1, Math.abs(pace - lastStride) / dt / 4))
    lastStride = glide ? pace : -1
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    scene.draw(progress, w, h, view, camera.matrixWorld, sy)
    const settled = !drag?.axis && !glide && zoom < 0.03
    for (const [index, btn] of buttons.entries()) {
      if (!settled || (index !== current && (s !== 0 || scene.flat || Math.floor(index / 3) !== i)))
        btn.hidden = true
    }
    plaque.hidden = !settled
    if (settled) {
      if (scene.flat) {
        // Match the 2D fallback to the same glass card and clickable frame.
        const scale = fit(i, s, w, h),
          factor = scale.sx
        const cx = w / 2 + (s ? 0 : mount.center.x * factor),
          cy = sy + (room.eye - mount.center.y) * scale.sy
        view.makeScale(2 / w, -2 / h, 1).setPosition(-1, 1, 0)
        const lower = cy + mount.height * scale.sy * 0.5,
          half = mount.width * factor * 0.5
        place(
          buttons[current],
          [new Vector3(cx - half, cy - mount.height * scale.sy * 0.5, 0), new Vector3(cx + half, lower, 0)],
          w,
          h,
          true,
        )
        point.set(cx, lower, 0)
      } else {
        place(buttons[current], mount.corners, w, h, true)
        if (!s) room.lateral.forEach((corners, k) => place(buttons[i * 3 + 2 - k], corners, w, h, false))
        point.copy(mount.foot).applyMatrix4(view)
        point.set((point.x + 1) * w * 0.5, (1 - point.y) * h * 0.5, 0)
      }
      const cx = clamp(point.x, plaque.offsetWidth / 2 + 8, w - plaque.offsetWidth / 2 - 8)
      plaque.style.left = cx + 'px'
      plaque.style.top = point.y + 'px'
      plaque.style.setProperty('--shine', 40 + x * 35 + '%')
    }
    dust.style.transform = 'translate(' + -x * 18 + 'px,' + -y * 15 + 'px)'
    if (approach && zoom > 0.97) {
      zoom = approach
      return
    }
    if (
      intro ||
      glide ||
      (!reduced.matches && progress !== target) ||
      x !== mx ||
      y !== my ||
      zoom !== approach
    )
      wake()
  }
  let lastStride = -1,
    showing = 0
  function go(n: number, velocity = 0, jump = false) {
    const next = wrap(n, count)
    const around = Math.round(progress),
      half = Math.floor(count / 2)
    target = around + wrap(next - around + half, count) - half
    const distance = target - progress
    const crossing = wrap(Math.floor(Math.min(progress, target) + 0.0001), 3) === 2
    const throughDoor = crossing || Math.abs(distance) > 1.02
    const time = throughDoor ? 3200 : 1750
    const duration = clamp(
      (time * Math.abs(distance) ** 0.76) / (1 + Math.min(0.38, Math.abs(velocity) * 0.19)),
      340,
      3650,
    )
    const direct = jump && Math.abs(distance) > 1.05
    glide =
      distance && !direct && !reduced.matches
        ? {
            from: progress,
            start: performance.now(),
            duration,
            initial:
              Math.sign(distance) *
              clamp(
                (Math.sign(distance) * velocity * duration) / 1000,
                0,
                Math.abs(distance) * (throughDoor ? 1.05 : 1.5),
              ),
          }
        : null
    if (!glide) {
      progress = target
      if (direct && !reduced.matches) {
        intro = 1
        stage.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 375, easing: 'ease-out' })
      }
    }
    if (current !== next) {
      current = next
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
      const crossing = wrap(Math.floor(drag.from + (delta < 0 ? -0.0001 : 0)), 3) === 2
      target = drag.from + clamp(delta, -1, 1) * (touch ? (crossing ? 0.44 : 0.65) : 0.93)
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
      if (get('#stage').inert || ev.ctrlKey || drag) return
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
        // A sustained wheel must not accelerate past several paintings or
        // reverse around the loop. Allow immediate deliberate reversals.
        if (glide && Math.sign(target - progress) === direction && Math.abs(target - progress) > 0.025) {
          wheel = 0
          return
        }
        move(direction)
        idle = now + 760
        wheel = 0
      }
    },
    { passive: false },
  )
  window.addEventListener('resize', wake)
  window.addEventListener('pageshow', wake)
  onStop(0)
  wake()
  return {
    arrival: (remaining: number) => {
      arrival = remaining
      wake()
    },
    room: (i: number) => go(i * 3, 0, true),
    visit: (work: Work) => go(works.indexOf(work), 0, true),
    move,
    focus: (value: boolean) => {
      approach = +value
      mx = my = 0
      wake()
    },
    index: () => Math.floor(current / 3),
    work: () => works[current],
  }
}
