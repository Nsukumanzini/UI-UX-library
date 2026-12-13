import { Matrix4, Vector3 } from 'three'
import { rooms, type Room, type Rect } from './collection'
import { X, Y, bay, entry, passage, doorHalf, lintel, distance, feature, surround } from './plan'

export type Mount = { corners: Vector3[]; foot: Vector3; width: number; height: number; center: Vector3 }
type P = [number, number, number]
type V = [...P, number, number, number, number]
type Surface = (s: number, t: number, relief: number) => P

// The entrance of room n+1 is flush with the far end of room n's passage.
// Rebasing here keeps the walk reversible and independent of the number of laps.
function build(room: Room) {
  const [l, t, r, b] = room.bounds
  const L = l - X,
    R = r - X,
    eye = b - Y,
    H = b - t
  const next = new Matrix4().makeRotationY(-Math.PI / 2).setPosition(R + passage + entry, 0, bay)
  const mounts: Mount[] = []
  const front: number[] = [],
    wing: number[] = []
  let buffer = front
  function quad(a: V, b: V, c: V, d: V) {
    buffer.push(...a, ...b, ...c, ...a, ...c, ...d)
  }
  function rect(surface: Surface, area: Rect, out = 0, mode = 0, light = 1) {
    const [l, t, r, b] = area
    const point = (s: number, v: number): V => [...surface(s, v, out), s, v, mode, light]
    quad(point(l, t), point(r, t), point(r, b), point(l, b))
  }
  function framed(surface: Surface, frame: Rect, canvas: Rect) {
    const [x, y, x2, y2] = frame
    function ring([l, t, r, b]: Rect, d: number, light: number): V[] {
      return [
        [l, t],
        [r, t],
        [r, b],
        [l, b],
      ].map(([s, v]) => [...surface(s, v, d), s, v, 2, light])
    }
    function bevel(outer: V[], inner: V[]) {
      outer.forEach((p, i) => {
        const j = (i + 1) % 4
        quad(p, outer[j], inner[j], inner[i])
      })
    }
    const step = room.id === 'modern' ? 9 : 14
    const rim = ring(frame, step, 1),
      lip = ring(canvas, step, 1)
    bevel(ring([x - 1, y - 1, x2 + 1, y2 + 1], 0, 0.28), rim)
    bevel(rim, lip)
    bevel(lip, ring(canvas, step - 5, 0.55))
    rect(surface, canvas, step - 5)
    const vec = (u: number, v: number) => new Vector3(...surface(u, v, step))
    mounts.push({
      corners: [vec(x, y), vec(x2, y), vec(x2, y2), vec(x, y2)],
      foot: vec((x + x2) * 0.5, y2),
      width: x2 - x,
      height: y2 - y,
      center: vec((x + x2) * 0.5, (y + y2) * 0.5),
    })
  }
  const back: Surface = (u, v, d) => [u - X, b - v, -distance + d]
  rect(back, room.bounds)
  const featureMount = feature(room)
  framed(back, featureMount.frame, featureMount.canvas)
  function plane(a: P, b: P, c: P, d: P, mode: number) {
    const v = (p: P): V => [...p, 0, 0, mode, 1]
    quad(v(a), v(b), v(c), v(d))
  }
  // Polished floor and coffered ceiling. These continue under the exit,
  // including the sill, so the passage is open all the way to the next room.
  for (const y of [0, H]) {
    const kind = y ? 4 : 3
    plane([L, y, -distance], [R, y, -distance], [R, y, entry], [L, y, entry], kind)
    if (!y)
      plane(
        [R, 0, bay - doorHalf],
        [R + passage, 0, bay - doorHalf],
        [R + passage, 0, bay + doorHalf],
        [R, 0, bay + doorHalf],
        3,
      )
  }
  const endPanel = (distance * L) / X
  plane([L, H, endPanel], [L, H, -distance], [L, 0, -distance], [L, 0, endPanel], 5)
  // Project the original angled frame at the left into world space.
  const [u, v, v2, q, s, s2] = room.left
  const left = [
    [u, v],
    [u, v2],
    [q, s],
    [q, s2],
  ].map(([px, py]) => {
    const f = L / (px - X)
    // In the Marble Hall and the Modern Wing the small picture hangs
    // on the recessed far wall instead of the return.
    if (px >= l) return new Vector3(px - X, b - py, -distance)
    return new Vector3(L, eye + (Y - py) * f, -distance * f)
  })
  buffer = wing
  const side: Surface = (u, v, d) => [R - d, b - v, u - entry]
  const first: Surface = (u, v, d) => [R - d, b - v, u - distance]
  for (const slot of [1, 2]) {
    const offset = bay * (slot - 1)
    const { frame, canvas } = surround(room, slot)
    const move = ([x, y, r, b]: Rect): Rect => [x + offset, y, r + offset, b]
    rect(slot === 1 ? first : side, [offset, t, offset + bay, b])
    framed(slot === 1 ? first : side, move(frame), move(canvas))
  }
  const start = bay * 2,
    end = bay * 3,
    center = entry + bay
  const a = center - doorHalf,
    c = center + doorHalf,
    head = b - lintel
  // Three solid pieces leave an actual opening in the wall.
  rect(side, [start, t, a - 33, b])
  rect(side, [c + 33, t, end, b])
  rect(side, [a - 33, t, c + 33, head - 46])
  // Deep stepped architrave with projecting mouldings above the threshold.
  const profile = [
    [0, 0, 0.52],
    [2, 14, 0.91],
    [6, 16, 1.13],
    [9, 12, 0.85],
    [24, 13, 1],
    [29, 17, 1.08],
    [33, 16, 0.86],
  ]
  function trim([w, d, tone]: number[]): V[] {
    const x = a - 33 + w,
      z = c + 33 - w,
      top = head - 46 + (w * 46) / 33
    return [
      [x, b],
      [x, top],
      [z, top],
      [z, b],
    ].map(([s, v]) => [...side(s, v, d), s, v, 2, tone])
  }
  function edging(A: V[], B: V[]) {
    for (let j = 0; j < 3; j++) quad(A[j], A[j + 1], B[j + 1], B[j])
  }
  for (let i = 1; i < profile.length; i++) edging(trim(profile[i - 1]), trim(profile[i]))
  const jamb = (depth: number, tone: number) => {
    const ofs = ((depth + 16) / (passage + 16)) * 130
    return [
      [a, b],
      [a, head],
      [c, head],
      [c, b],
    ].map(([u, v]): V => [...side(u, v, -depth), u + (u === a ? ofs : -ofs), v, 0, tone])
  }
  const inside = [
    [-16, 1],
    [-6, 0.65],
    [8, 0.88],
    [65, 0.58],
    [passage - 18, 0.96],
    [passage, 1.22],
  ]
  for (let j = 1; j < inside.length; j++)
    edging(jamb(inside[j - 1][0], inside[j - 1][1]), jamb(inside[j][0], inside[j][1]))
  const filler: Surface = (u, v, d) => [R - d, b - v, bay - distance + ((u - 57) * (distance - entry)) / 21]
  rect(filler, [57, t, 78, b], 0, 0, 0.72)
  for (let j = 0; j < 3; j++) {
    const wall: Surface = (u, v, d) => [
      L + d,
      b - v,
      endPanel + ((j + 1 - (u - start) / bay) * (entry - endPanel)) / 3,
    ]
    rect(wall, [start, t, end, b], 0, 0, 0.76)
  }
  // Rear return beside the doorway. Use a strip of the same wall covering.
  const rear: Surface = (u, v, d) => [R - (u - a) * ((R - L) / (c - a)), b - v, entry - d]
  const rearU = (x: number) => a + ((R - x) * (c - a)) / (R - L)
  // Align the entrance with the exit on the other end of the passage.
  rect(rear, [a, t, rearU(doorHalf), b], 0, 0, 0.77)
  rect(rear, [rearU(doorHalf), t, rearU(-doorHalf), head], 0, 0, 0.77)
  rect(rear, [rearU(-doorHalf), t, c, b], 0, 0, 0.77)
  const lateral = [left, mounts[1].corners]
  return { front: new Float32Array(front), wing: new Float32Array(wing), L, R, H, eye, next, mounts, lateral }
}
export const halls = rooms.map(build)
