// Optional offline bake for the room materials. Run with Node 24 and sharp installed.
// Inverse perspective maps each canvas through its four measured frame corners.
// Send one texture per room to the GPU instead of multiple filtered surface layers.
const sharp = require('sharp')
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
  const [a, b, c, d] = room.canvas
  for (const [i, quad] of [[a, b, d, c, b, d], room.left, room.right].entries()) {
    const {
      data: art,
      info: { width: w, height: h },
    } = await raw('public/art/' + room.works[i].id + '.webp')
    const [l, t, bt, r, q, bq] = quad
    // Mount the full photograph on a charcoal mat inside the fixed central frame.
    const aspect = (r - l) / (bt - t)
    const sx = i ? 1 : Math.min(1, w / h / aspect) * 0.965
    const sy = i ? 1 : Math.min(1, aspect / (w / h)) * 0.965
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
            const tx = Math.round((w - 1) * sample(0.5 + (u - 0.5 + (j * 0.32) / (r - l)) / sx))
            const ty = Math.round((h - 1) * sample(0.5 + (v - 0.5 + (k * 0.32) / height) / sy))
            for (let f = 0; f < 3; f++) rgb[f] += art[(ty * w + tx) * 3 + f] / 9
          }
        const border = Math.min((sx / 2 - Math.abs(u - 0.5)) * (r - l), (sy / 2 - Math.abs(v - 0.5)) * height)
        const edge = Math.min(u, 1 - u, v, 1 - v)
        const shade = (1 - 0.5 * Math.exp(-edge * 135)) * (i ? 0.79 : 1)
        for (let f = 0; f < 3; f++) {
          const mat = border > -1.4 ? [184, 149, 96] : [34, 30, 26]
          const val = border < 0 && !i ? mat[f] * (1.13 - 0.28 * v) : rgb[f]
          wall[ind + f] = clamp(val * shade)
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
