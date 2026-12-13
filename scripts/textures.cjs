// Optional offline bake for the room materials. Run with Node 24 and sharp installed.
// Inverse perspective maps each canvas through its four measured frame corners.
// Send one texture per room to the GPU instead of multiple filtered surface layers.
const sharp = require('sharp')
const { feature } = require('../src/plan.ts')
const { rooms, works } = require('../src/collection.ts')
const { mkdirSync } = require('node:fs')
for (const name of ['gallery', 'mobile', 'preview', 'catalog', 'zoom', 'tones'])
  mkdirSync('public/' + name, { recursive: true })
const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)))
const sample = (v) => Math.max(0, Math.min(1, v))
const raw = (path) =>
  sharp(path).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
async function bake(room) {
  const { data: wall, info } = await raw('public/rooms/' + room.id + '.webp')
  const { canvas, inset } = feature(room)
  const [a, b, c, d] = canvas
  // Shift the carved rails intact and extend the adjacent wall texture.
  const original = Buffer.from(wall)
  const [left, top, right, bottom] = room.frame
  const [start, end] = {
    salon: [382, 1282],
    marble: [448, 1224],
    garden: [473, 1264],
    blue: [511, 1174],
    modern: [481, 1315],
  }[room.id]
  const lo = left + inset - 14,
    hi = right - inset + 14
  for (let y = top - 48; y < bottom + 56; y++) {
    const blend = sample(Math.min(y - top + 48, bottom + 56 - y) / 32)
    for (let x = start; x < end; x++) {
      const offset =
        x < lo + 65
          ? -inset * Math.min(1, (x - start) / (lo - start))
          : x > hi - 65
            ? inset * Math.min(1, (end - x) / (end - hi))
            : inset * ((2 * (x - lo - 65)) / (hi - lo - 130) - 1)
      const src = x + offset,
        ix = Math.floor(src)
      const k = 3 * (y * info.width + x),
        j = 3 * (y * info.width + ix)
      for (let f = 0; f < 3; f++)
        wall[k + f] = clamp(
          original[k + f] * (1 - blend) +
            blend * (original[j + f] * (1 - src + ix) + original[j + 3 + f] * (src - ix)),
        )
    }
  }
  for (const [i, quad] of [[a, b, d, c, b, d], room.left, room.right].entries()) {
    const {
      data: art,
      info: { width: w, height: h },
    } = await raw('public/art/' + room.works[i].id + '.webp')
    const [l, t, bt, r, q, bq] = quad
    for (let x = Math.max(0, l); x < Math.min(r, info.width); x++) {
      const fraction = (x + 0.5 - l) / (r - l),
        top = t + (q - t) * fraction,
        height = bt + (bq - bt) * fraction - top
      const u = (fraction * (bq - q)) / height
      for (let y = Math.round(top); y < Math.round(top + height); y++) {
        const v = sample((y + 0.5 - top) / height)
        const ind = (y * info.width + x) * 3
        // Multisample to retain subtle brushwork on the oblique side walls.
        const rgb = [0, 0, 0]
        for (let j = -1; j <= 1; j++)
          for (let k = -1; k <= 1; k++) {
            const tx = Math.round((w - 1) * sample(0.5 + (u - 0.5 + (j * 0.32) / (r - l))))
            const ty = Math.round((h - 1) * sample(0.5 + (v - 0.5 + (k * 0.32) / height)))
            for (let f = 0; f < 3; f++) rgb[f] += art[(ty * w + tx) * 3 + f] / 9
          }
        const edge = Math.min(u, 1 - u, v, 1 - v)
        const shade = (1 - 0.5 * Math.exp(-edge * 135)) * (i ? 0.79 : 1)
        for (let f = 0; f < 3; f++) {
          wall[ind + f] = clamp(rgb[f] * shade)
        }
      }
    }
  }
  const atlas = sharp(wall, { raw: info })
  for (const [name, width, quality] of [
    ['gallery', 1672, 95],
    ['mobile', 1280, 93],
    ['preview', 512, 80],
  ]) {
    await atlas
      .clone()
      .resize({ width })
      .webp({ quality })
      .toFile('public/' + name + '/' + room.id + '.webp')
  }
}
async function run() {
  for (const room of rooms) await bake(room)
  for (const work of works.flatMap((w) => (w.alternate ? [w, { id: w.alternate }] : [w]))) {
    const source = sharp('public/art/' + work.id + '.webp')
    await source
      .clone()
      .resize(1080, 1280, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 92 })
      .toFile('public/thumbs/' + work.id + '.webp')
    await source
      .clone()
      .resize(12, 12, { fit: 'fill' })
      .blur(1.4)
      .webp({ quality: 90 })
      .toFile('public/tones/' + work.id + '.webp')
    await source
      .clone()
      .resize(570, 780, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84 })
      .toFile('public/catalog/' + work.id + '.webp')
    await source
      .clone()
      .resize(1900, 1900, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 92 })
      .toFile('public/zoom/' + work.id + '.webp')
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
