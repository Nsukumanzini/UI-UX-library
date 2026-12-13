import { PerspectiveCamera } from 'three'
import { wrap } from './collection'
import { halls } from './architecture'
import { bay, distance, entry, passage } from './plan'
import { clamp } from './ui'

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}
const TAU = 2 * Math.PI
const setback = 715
export const camera = new PerspectiveCamera(48, 1, 2, 6800)

export function fit(index: number, slot: number, w: number, h: number) {
  const { mounts } = halls[index],
    m = mounts[slot]
  const aspect = w / h,
    portrait = clamp((1.28 - aspect) / 0.65, 0, 1)
  const compact = h < 880 && w <= 760 && (h > 560 || aspect <= 1)
  const sy =
    (compact ? (aspect < 0.65 ? 0.46 : 0.425) : 0.49) - 0.03 * portrait + 0.037 * clamp(aspect - 1.78, 0, 1)
  if (!slot) {
    const visibleWidth = clamp(1090 * aspect, 890, 1600)
    const visibleHeight = clamp(visibleWidth / aspect, 830, Math.max(975, (visibleWidth / aspect) * 0.8))
    const scale = Math.min(
      (w * 0.84) / m.width,
      Math.max(w / visibleWidth, h / visibleHeight),
      (h * 0.49) / m.height,
    )
    return { sx: scale, sy: scale, origin: sy }
  }
  const size = Math.min((w * 0.835) / m.width, (h * (w < 760 && aspect > 1 ? 0.43 : 0.48)) / m.height)
  return { sx: size, sy: size, origin: sy - (index === 1 ? 0.026 : 0) }
}

// A walk is parameterised by distance along the route, not a timer for
// each object. Reversing a gesture retraces precisely the same path.
export function position(
  stop: number,
  w: number,
  h: number,
  lookX: number,
  lookY: number,
  intro: number,
  zoom: number,
  still: boolean,
  arrival = 0,
) {
  const i = wrap(Math.floor(stop / 3)),
    next = wrap(i + 1),
    local = wrap(stop, 3)
  const s = Math.floor(local),
    t = local - s
  const room = halls[i],
    to = halls[next]
  const from = fit(i, s, w, h),
    end = fit(s === 2 ? next : i, (s + 1) % 3, w, h)
  const motion = Math.sin(t * Math.PI)
  const side = room.R - setback
  let x = 0,
    y = room.eye,
    z = 0,
    yaw = 0,
    pace = 0
  if (s === 0) {
    // Walk into the salon, then turn to the adjacent wall.
    x = side * t - 56 * motion
    z = -(distance - bay / 2) * t
    yaw = -Math.PI * 0.5 * mix(t, ease(t), 0.29)
    pace = 5.5 * t
  } else if (s === 1) {
    // Step back and look towards the next frame while moving along the wall.
    x = side - 100 * motion
    z = (distance - bay / 2) * (t - 1)
    yaw = -Math.PI * 0.5 - 0.26 * Math.sin(TAU * t)
    pace = 5.55 * t
  } else {
    // Look through the opening before crossing the sill. The horizontal
    // tangent is aligned to the new room well before reaching the door.
    const advance = t * (0.69 + 0.31 * t)
    x = side + (setback + passage + entry) * advance
    z = bay * ease(t / 0.42)
    yaw = -Math.PI * 0.5 - 0.71 * ease(t / 0.18) * (1 - ease((t - 0.15) / 0.285))
    y = mix(room.eye, to.eye, ease((t - 0.34) / 0.52))
    pace = 11 * advance + 2 * ease(t / 0.42)
  }
  const bias = s === 2 ? ease((t - 0.49) / 0.51) : t
  const startRange = (s ? setback : distance) - 14
  const endRange = (s === 2 ? distance : setback) - 14
  let fx = mix(from.sx * startRange, end.sx * endRange, bias)
  let fy = mix(from.sy * startRange, end.sy * endRange, bias)
  const sy = mix(from.origin, end.origin, bias)
  // Widen the lens slightly during a turn so the opening stays in view.
  const wide = s === 2 ? ease(t / 0.16) * (1 - ease((t - 0.4) / 0.48)) : motion * 0.31
  fx = mix(fx, Math.min(w * 0.69, h * 1.07), wide * 0.82)
  fy = mix(fy, Math.min(w * 0.69, h * 1.07), wide * 0.82)
  const stride = still ? 0 : motion
  const sway = stride * Math.sin(Math.PI * pace) * 4.1
  const rise = stride * Math.sin(TAU * pace) * 2.9
  const forward = (intro * 43 + zoom * 201) * (s ? 0.7 : 1)
  // Travel from just inside the threshold to the normal first viewing position.
  if (arrival > 0 && !still) {
    const phase = arrival * 3 * Math.PI,
      weight = Math.sin(arrival * Math.PI)
    z += 840 * arrival
    x += weight * (54 + Math.sin(phase) * 5)
    y += weight * Math.sin(phase * 2) * 3
    yaw -= weight * 0.048
  }
  const sideways = sway + lookX * 19
  camera.position.set(
    x + sideways * Math.cos(yaw) - forward * Math.sin(yaw),
    y + rise - lookY * 13 + zoom * 19,
    z - sideways * Math.sin(yaw) - forward * Math.cos(yaw),
  )
  camera.rotation.set(lookY * 0.006 - stride * 0.012, yaw + lookX * 0.009, -sway * 0.001, 'YXZ')
  camera.fov = (2 * Math.atan(h / (2 * fy)) * 180) / Math.PI
  camera.aspect = w / fx / (h / fy)
  camera.updateProjectionMatrix()
  camera.projectionMatrix.elements[9] = 2 * sy - 1
  camera.updateMatrixWorld()
  return { i, s, fx, fy, sy: sy * h, pace }
}
