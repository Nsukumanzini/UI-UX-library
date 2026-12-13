// Bake two gallery bays and a door surround for each wing. The mouldings
// come from the original interiors. The opening itself is cut in the mesh.
const sharp = require('sharp')
const { rooms } = require('../src/collection.ts')
const { bay, doorHalf, lintel, surround } = require('../src/plan.ts')
const { mkdirSync } = require('node:fs')
const paths = [
  ['wings', 2880, 94],
  ['compact', 1920, 91],
  ['draft', 600, 82],
]
for (const [path] of paths) mkdirSync('public/' + path, { recursive: true })
const surfaces = {
  salon: { wall: [1272, 1412], pillar: [1414, 1490], width: 74, top: 124, base: 642 },
  marble: { wall: [1173, 1220], pillar: [310, 448], width: 105, top: 233, base: 708 },
  garden: { wall: [1310, 1430], pillar: [1224, 1299], width: 69, top: 219, base: 618 },
  blue: { wall: [1296, 1385], pillar: [1196, 1286], width: 80, top: 190, base: 630 },
  modern: { wall: [1234, 1343], pillar: [1329, 1353], width: 24, top: 200, base: 683 },
}
const saturate = (x) => Math.min(1, Math.max(0, x))
const mirror = (x) => 1 - Math.abs((((x % 2) + 2) % 2) - 1)
const smooth = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))
const input = (file) =>
  sharp('public/' + file + '.webp')
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true })
async function build(room) {
  const id = room.id
  const [photo, ...art] = await Promise.all([
    input('rooms/' + id),
    ...room.works
      .slice(1)
      .reverse()
      .map((w) => input('thumbs/' + w.id)),
  ])
  const tex = surfaces[id],
    [l, t, r, b] = room.bounds
  const buffer = photo.data
  const [a0, b0, c0, d0] = room.frame,
    [a1, b1, c1, d1] = room.canvas
  const width = 2880,
    height = Math.round((width * (b - t)) / (bay * 3)),
    output = Buffer.alloc(width * height * 3)
  function sample(x, y) {
    return (Math.max(0, Math.min(940, y | 0)) * 1672 + Math.max(0, Math.min(1671, x | 0))) * 3
  }
  function map(x, a, b, left, right) {
    return left + (right - left) * saturate((x - a) / (b - a))
  }
  const modern = id === 'modern'
  for (let slot = 1; slot <= 3; slot++) {
    const door = slot === 3
    const { frame, canvas } = door
      ? {
          frame: [bay / 2 - doorHalf - 33, b - lintel - 46, bay / 2 + doorHalf + 33, b + 9],
          canvas: [bay / 2 - doorHalf, b - lintel, bay / 2 + doorHalf, b],
        }
      : surround(room, slot)
    const [L, T, R, B] = frame,
      [A, C, D, E] = canvas
    const source = art[slot - 1]
    const unit = width / 3
    for (let j = 0; j < height; j++) {
      const y = t + ((j + 0.5) * (b - t)) / height
      for (let i = 0; i < unit; i++) {
        const x = ((i + 0.5) * bay) / unit,
          u = x / bay
        const k = (j * width + (slot - 1) * unit + i) * 3
        let px = tex.wall[0] + (tex.wall[1] - tex.wall[0]) * mirror(u * 4.15)
        let py = y
        if (y < tex.top || y >= tex.base) px = map(u, 0, 1, a0 - 22, c0 + 22)
        if (id === 'garden' && y >= tex.top && y < tex.base) py = 225 + mirror((y - 225) / 170) * 170
        if (id === 'salon' && Math.abs(y - 570) < 17 && px < 1280) px += 18
        if (id === 'marble' && y > 604 && y < 637) py -= 40
        if (id === 'blue' && y < tex.top) px = map(u, 0, 1, 953, 1199)
        if (id === 'modern' && y > 594 && y < 621 && px < 1242) px += 20
        let base = sample(px, py),
          data = buffer
        let light = 0.81 + 0.26 * Math.cos((u - 0.5) * Math.PI)
        if (y > tex.top && y < tex.base)
          light += 0.31 * Math.exp(-((u - 0.5) ** 2 * 10 + ((y - t) / 310) ** 2))
        if (id === 'salon' || id === 'blue')
          light += 0.7 * Math.exp(-(((u - 0.5) * 7) ** 2 + ((y - tex.top) / 162) ** 2))
        if (id === 'garden' || id === 'marble' || modern) {
          const sun = x + 0.64 * y + slot * 97
          light *=
            0.89 +
            0.32 * smooth((sun - 265) / 16) * smooth((485 - sun) / 12) +
            0.28 * smooth((sun - 505) / 7) * smooth((615 - sun) / 13)
        }
        const margin = Math.min(x, bay - x)
        if (margin < tex.width / 2) {
          const frac = x < bay / 2 ? 0.5 + x / tex.width : 0.5 - (bay - x) / tex.width
          base = sample(tex.pillar[0] + frac * (tex.pillar[1] - tex.pillar[0]), y)
          light = modern ? 0.6 : 0.91
        } else light *= 1 - 0.33 * Math.exp(-(margin - tex.width / 2) / 16)
        // Narrow raking light and recessed panels.
        const inset = Math.min(margin - tex.width / 2 - 16, y - tex.top - 15, tex.base - y - 14)
        if (!modern && id !== 'marble' && !door && Math.abs(inset) < 3) {
          base = sample(a1 - 6 + inset, b1 + 50 + mirror((x + y) / 109) * 100)
          light *= inset > 1 ? 0.44 : 0.94
        }
        const border = Math.min(x - L, R - x, y - T, B - y),
          inner = Math.min(x - A, D - x, y - C, E - y)
        if (border < 0) {
          const dist = Math.hypot(Math.max(0, L - x, x - R), Math.max(0, T + 12 - y, y - B - 12))
          light *= 1 - 0.72 * Math.exp(-dist / 15)
          if (!door && x > R + 16 && x < R + 38 && y > B - 36 && y < B - 22) {
            base = sample(1240, 573)
            light = 1.1 + (0.6 - Math.abs((x - R - 27) / 12)) * 0.18
          }
        } else if (inner < 0) {
          // A nine-slice map keeps the corners and carved mouldings intact.
          const fx =
            x < A ? map(x, L, A, a0 + 1, a1 - 1) : x > D ? map(x, D, R, c1 + 1, c0 - 1) : map(x, A, D, a1, c1)
          const fy =
            y < C ? map(y, T, C, b0 + 1, b1 - 1) : y > E ? map(y, E, B, d1 + 1, d0 - 1) : map(y, C, E, b1, d1)
          base = sample(fx, fy)
          light = (door ? 0.86 : 1.04) * (1 - 0.25 * Math.exp(-border / 1.8))
          if (door && modern) light *= 0.67 + 0.46 * Math.sin(border * 0.47)
        } else if (door) {
          // The inside of this area supplies the material for the deep jambs.
          base = sample(tex.wall[0] + mirror(x / 135) * (tex.wall[1] - tex.wall[0]), py)
          light = 0.84 + 0.16 * Math.cos(x / 48)
        } else {
          const { width: w, height: h } = source.info
          data = source.data
          const sx = (x - A) / (D - A),
            sy = (y - C) / (E - C)
          base = (Math.min(h - 1, Math.floor(h * sy)) * w + Math.min(w - 1, Math.floor(w * sx))) * 3
          light =
            (0.95 + 0.16 * (1 - sy)) * (1 - 0.59 * Math.exp(-inner / 2.5) - 0.13 * Math.exp(-(y - C) / 17))
        }
        for (let c = 0; c < 3; c++) {
          const val = data[base + c] * light * (data === buffer ? 1 : [1.02, 0.99, 0.94][c])
          output[k + c] = Math.max(0, Math.min(255, Math.round(val)))
        }
      }
    }
  }
  const atlas = sharp(output, { raw: { width, height, channels: 3 } })
  for (const [folder, w, quality] of paths)
    await atlas
      .clone()
      .resize(w)
      .webp({ quality })
      .toFile('public/' + folder + '/' + id + '.webp')
  console.log(id, width, height)
}
;(async () => {
  for (const room of rooms) await build(room)
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
