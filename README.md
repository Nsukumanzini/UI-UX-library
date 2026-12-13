# Aurelle

A virtual private gallery with five rooms, fifteen stops featuring sixteen 4Ever Yung photographs, and an original generative piano and ambient score. All content is served locally. No account, API key, or backend is required.

## Explore

- Scroll, swipe vertically or horizontally, or use the arrow keys to walk the collection. Each room has three stops. The next step after the third work takes you through the doorway into the next room. Reverse direction to retrace the walk.
- Use the five diamonds or the Room index to jump to a room. Click the painting or its glass card, or press Enter with the page focused to inspect the current work. Use the arrow keys to browse the works.
- In the artwork viewer, select Zoom. Drag to pan, pinch or scroll to change scale, and select the percentage to fit the painting to the screen. The keyboard also supports +, −, 0 and the arrows.
- Escape closes the topmost view. F toggles fullscreen. Browsers without fullscreen access use a minimal interface.
- In Collection, search by title or artist, filter by room, and use the heart to save an artwork to this browser. Sound starts only when selected.

## Run and build

Use Node.js 22.12+ or 24 with npm. Run `npm ci`, then `npm run dev`. The default local address is http://localhost:3000.

`npm run build` type-checks the source, tests and configuration, then creates the static website in `dist/`. Serve the contents from the root of an HTTP host. Use `npm run preview` to serve the build locally after stopping the dev server.

`npm test` runs the Playwright suite. It uses /usr/bin/chromium if available. Otherwise install the test browser once with `npx playwright install chromium`.

## Design and sources

The tour uses a Three.js perspective camera and WebGL 2. A single canvas draws the walls, ceiling, floor and raised frames. A continuous path connects all fifteen stops featuring sixteen 4Ever Yung photographs. The camera turns, follows the long wall, then crosses a three-dimensional threshold with the adjoining gallery visible ahead. When sound is enabled, quiet footsteps follow the camera. Lighting changes with the view angle. The tour respects reduced motion and falls back to Canvas 2D if WebGL is unavailable or lost.

On phones the canvas is capped at 950,000 pixels. The renderer retains at most two detailed room textures and two small previews for each of the five rooms. The collection loads smaller images as needed. Zoom requests the larger reproduction only while in use, up to 1900 pixels on phones.

The room textures are AI-generated interiors. In-room reproductions are fitted and lit to match their frames. The viewer shows each full work without the room lighting. Source URLs are in `public/sources.txt`, with titles, artists and wall labels in `src/collection.ts`. The 16 original WebP images are from Percy Mathebula’s 4Ever Yung gallery. The Group Portrait viewer includes a second view with the artist.

Edit each record in `src/collection.ts` to update its title, date, medium, note and numeric rand price. Set `preview` to `false` only after confirming all details for that record. The series names are from the portfolio. Prices, dates and specific materials are illustrative. Multiple views of the same work share a sample price. Cormorant Garamond and Manrope are bundled through Fontsource. The soundtrack is synthesized in the browser via Web Audio.

The optimized images are included in the source. To regenerate them after changing the room or art files, use Node 24, install Sharp with `npm install --no-save sharp`, then run `node scripts/textures.cjs` and `node scripts/walls.cjs` before building.

## Reception

The root URL opens a reception scene with Percy Mathebula’s original editorial portrait framed with a CSS clipping path. A Three.js projection aligns the desk and marble floor, with hinged CSS doors and motion adapted from 4Ever Yung’s MuseumStage. Select Enter gallery, swipe up or scroll forward to begin the tour. Select the Aurelle wordmark to return. Use /#gallery to start directly in the salon. Reduced motion skips the entrance and walking animations.

The About book on the counter is also available from the About menu. Use the arrow buttons, keyboard or a horizontal swipe to change chapters. The biography is adapted from https://4everyung.vercel.app/about/ and the two original photographs are from the studio directory of Nsukumanzini/4EverYung.

Percy's portrait uses separate head and torso masks from the same original photo. The entry nod, breathing and eyelid movement run in CSS while reception is visible and pause behind open dialogs. Hover or focus the About book for a small head tilt. Reduced motion leaves the portrait still.
