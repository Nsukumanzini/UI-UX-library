# Aurelle — Private Art Gallery

[Visit the live gallery](https://aurelle-gallery.nsukuog.chatgpt.site)

Explore fifteen paintings across five rooms with an optional piano and ambient soundtrack. The gallery runs entirely in the browser. All images, fonts and audio are included or generated locally.

[![The Grand Salon with Albert Bierstadt’s Among the Sierra Nevada, California in a gilded frame](public/gallery/salon.webp)](https://aurelle-gallery.nsukuog.chatgpt.site)

## Explore

- Swipe vertically or horizontally, scroll, use the left and right arrow keys, or choose a room in the index.
- Click a painting, or press Enter with the page focused to view the central work. Use the arrow keys to browse the works.
- In the artwork viewer, select Zoom. Drag to pan, pinch or scroll to change scale, and select the percentage to fit the painting to the screen. The keyboard also supports +, −, 0 and the arrows.
- Escape closes the topmost view. F toggles fullscreen. Browsers without fullscreen access use a minimal interface.
- In Collection, search by title or artist, filter by room, and use the heart to save an artwork to this browser. Sound starts only when selected.

## Run and build

Use Node.js 22.12+ or 24 with npm. From the project directory, run

```sh
npm ci
npm run dev
```

The default local address is http://localhost:3000.

`npm run build` type-checks the source, tests and configuration, then creates the static website in `dist/`. Serve the contents from the root of an HTTP host. Use `npm run preview` to serve the build locally after stopping the dev server.

`npm test` runs the Playwright suite. It uses /usr/bin/chromium if available. Otherwise install the test browser once with `npx playwright install chromium`.

## Design and sources

The tour uses a Three.js perspective camera and WebGL 2. A single canvas draws the walls, ceiling, floor and raised frames. The camera follows a shallow arc and carries a swipe's velocity into the next view. Lighting changes with the view angle. The tour respects reduced motion and falls back to Canvas 2D if WebGL is unavailable or lost.

On phones the canvas is capped at 950,000 pixels. The renderer retains at most two detailed room textures and a small preview for each of the five rooms. The collection loads smaller images as needed. Zoom requests the larger reproduction only while in use, up to 1900 pixels on phones.

The room textures are AI-generated interiors. In-room reproductions are fitted and lit to match their frames. The viewer shows each full work without the room lighting. Source URLs are in `public/sources.txt`, with titles, artists and wall labels in `src/collection.ts`. The paintings are WebP reproductions, up to 3000 pixels on the long side. Cormorant Garamond and Manrope are bundled through Fontsource. The soundtrack is synthesized in the browser via Web Audio.

The optimized images are included in the source. To regenerate them after changing the room or art files, use Node 24, install Sharp with `npm install --no-save sharp`, then run `node scripts/textures.cjs` before building.
