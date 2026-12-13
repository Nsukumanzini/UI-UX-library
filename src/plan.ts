import type { Room, Rect } from './collection'

// The reference camera was calibrated at 200 scene units per metre. Both
// the offline materials and the runtime mesh use these same measurements.
export const X = 836,
  Y = 470.5,
  distance = 1150
export const bay = 660,
  entry = bay * 1.5,
  passage = 144
export const doorHalf = 212,
  lintel = 548
export function surround(room: Room, slot: number) {
  const modern = room.id === 'modern'
  const ratio = room.works[3 - slot].ratio
  const h = Math.min(modern ? 343 : 328, 427 / ratio)
  const w = h * ratio
  const border = modern ? 6 : 30
  const y = Y - (room.id === 'marble' ? 18 : 48)
  const rect = (p: number): Rect => [bay / 2 - w / 2 - p, y - h / 2 - p, bay / 2 + w / 2 + p, y + h / 2 + p]
  return { canvas: rect(0), frame: rect(border) }
}

// Keep the original height, centre and moulding thickness on the feature wall.
export function feature(room: Room) {
  const [l, t, r, b] = room.canvas
  const inset = Math.round((r - l - (b - t) * room.works[0].ratio) / 2)
  const narrow = ([x, y, z, w]: Rect): Rect => [x + inset, y, z - inset, w]
  return { canvas: narrow(room.canvas), frame: narrow(room.frame), inset }
}
