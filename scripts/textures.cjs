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
    const settings = {
      salon: [1, 1.12, 0.3, 1.7, 1.15, 1.08],
      garden: [1.02, 1.04, 0, 1, 1, 1.1],
      marble: [1.01, 1.15, 0.14, 1, 1, 1.04],
      blue: [1.01, 1.15, 0, 1.12, 1, 1],
      modern: [1, 1, 0.15, 1, 1, 0.99],
    }
    const [sx, sy, sep, sat, contrast, brightness] = !i
      ? settings[room.id]
      : room.id === 'salon'
        ? [1, 1, 0.45, 1.5, 1, 0.83]
        : [1, 1, 0.26, 1.4, 1, 0.79]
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
        const [R, G, B] = rgb
        const lum = R * 0.213 + G * 0.715 + B * 0.072
        const edge = Math.min(u, 1 - u, v, 1 - v)
        const occlusion = 1 - 0.53 * Math.exp(-edge * 135) - 0.12 * Math.exp(-v * 36)
        const glow = room.id === 'salon' && !i
        const pool = Math.max(0, 1 - Math.hypot((u - 0.46) * 1.4, v - 0.45) * 2.2)
        for (let f = 0; f < 3; f++) {
          const shaded = lum + (rgb[f] - lum) * sat
          let val = shaded * (1 - sep) + lum * [1.36, 1.19, 0.92][f] * sep
          val = (128 + (val - 128) * contrast) * brightness
          if (glow) val = val * [1.06, 1, 0.9][f] + [14, 7, 2][f] * (1 - v) + [26, 21, 7][f] * pool
          else val = val * [1, 0.979, 0.945][f] + (1 - v) * [8, 6, 4][f]
          wall[ind + f] = clamp(val * occlusion)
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
  for (const work of works) {
    const source = sharp('public/art/' + work.id + '.webp')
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
