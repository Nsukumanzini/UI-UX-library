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
const ratios: Record<string, number> = {
  madame: 760 / 1476,
  oxbow: 740 / 503,
  ermine: 760 / 1022,
  lisa: 760 / 1133,
  parasol: 760 / 944,
  sunrise: 740 / 574,
  irises: 740 / 566,
  sunflowers: 760 / 959,
  supremus: 1,
  red: 730 / 740,
}
export function surround(room: Room, slot: number) {
  const modern = room.id === 'modern'
  const ratio = ratios[room.works[3 - slot].id]
  const h = Math.min(modern ? 343 : 328, 427 / ratio)
  const w = h * ratio
  const border = modern ? 6 : 30
  const y = Y - (room.id === 'marble' ? 18 : 48)
  const rect = (p: number): Rect => [bay / 2 - w / 2 - p, y - h / 2 - p, bay / 2 + w / 2 + p, y + h / 2 + p]
  return { canvas: rect(0), frame: rect(border) }
}
