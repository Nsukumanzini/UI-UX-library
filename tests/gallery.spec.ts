import { test, expect, type Page } from '@playwright/test'
import { rooms, works } from '../src/collection'

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => {
    throw e
  })
  page.on('response', (res) => {
    expect(res.status(), res.url()).toBeLessThan(400)
  })
  await page.goto('/#gallery')
  await expect(page.locator('h1')).toHaveText(rooms[0].name)
})

async function expectStop(page: Page, index: number) {
  const work = works[index]
  const room = Math.floor(index / 3)
  const plaque = page.locator('.plaque')
  await expect(plaque.locator('strong')).toHaveText(work.title)
  await expect(plaque).toBeVisible()
  await expect(plaque).toContainText(work.artist)
  await expect(page.locator('.main-art:visible')).toHaveAccessibleName(
    'View ' + work.title + ' by ' + work.artist,
  )
  await expect(page.locator('h1')).toHaveText(rooms[room].name)
  await expect(page.locator('#steps button').nth(room)).toHaveAttribute('aria-current', 'true')
  await expect(page.locator('.count')).toHaveText('Artwork ' + String(index + 1).padStart(2, '0') + ' / 15')
}

test('drag, reverse and walk through the first doorway in both directions', async ({ page }) => {
  await page.mouse.move(900, 390)
  await page.mouse.down()
  await page.mouse.move(530, 410, { steps: 4 })
  await page.mouse.up()
  await expectStop(page, 1)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.keyboard.press('ArrowRight')
  await expectStop(page, 2)
  await page.mouse.wheel(0, 100)
  await expect(page.locator('.plaque')).toBeHidden()
  await expectStop(page, 3)
  await page.keyboard.press('ArrowUp')
  await expectStop(page, 2)
  await page.mouse.wheel(0, -100)
  await expectStop(page, 1)
  await page.locator('#index').click()
  await page.locator('[data-room="4"]').click()
  await expectStop(page, 12)
})

test('all fifteen paintings and their glass cards are reachable on the tour', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(new Set(works.map((w) => w.id)).size).toBe(15)
  for (const [index, work] of works.entries()) {
    await expectStop(page, index)
    await page.locator('.main-art:visible').click()
    await expect(page.locator('#art-title')).toHaveText(work.title)
    await page.keyboard.press('Escape')
    await page.locator('#next').click()
  }
  await expectStop(page, 0)
  await page.locator('#previous').click()
  await expectStop(page, 14)
  for (const i of [0, 3, 2, 1, 4]) {
    await page.locator('#steps button').nth(i).click()
    await expectStop(page, 3 * i)
  }
})

test('locating a side painting in the collection lands on that exact painting', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('nav [data-action=collection]').click()
  await page.locator('.art-card').nth(7).click()
  await page.locator('#location').click()
  await expectStop(page, 7)
})

test('catalog search, filtering, saving, reloading and visiting a work', async ({ page }) => {
  const collection = page.locator('nav [data-action=collection]')
  await collection.click()
  const items = page.locator('.art-card')
  await expect(items).toHaveCount(works.length)
  await page.locator('#search').fill('wildlife')
  await expect(items).toHaveCount(3)
  await page.locator('#filter').selectOption('3')
  await expect(items).toHaveCount(0)
  await page.getByText('Show all works').click()
  await page.locator('#filter').selectOption('3')
  await expect(items).toHaveCount(3)
  await items.first().click()
  await page.locator('.detail .save').click()
  await page.reload()
  await collection.click()
  await page.locator('#saved').click()
  await expect(items).toHaveCount(1)
  await items.first().click()
  await expect(page.locator('#art-title')).toHaveText(works[9].title)
  await page.locator('#location').click()
  await expect(page.locator('h1')).toHaveText('The Blue Salon')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.locator('nav [data-action=about]').click()
  await page.locator('.panel-close').click()
  await expect(page.locator('#panel')).not.toBeVisible()
  await page.locator('#sound').click()
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('#sound').click()
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false')
  await page.locator('#expand').click()
  await expect(page.locator('#expand')).toHaveAttribute('aria-label', 'Exit fullscreen')
  await page.locator('#expand').click()
  await expect(page.locator('#expand')).toHaveAttribute('aria-label', 'Enter fullscreen')
})

test('zoom, pan, reset, escape and traverse the works', async ({ page }) => {
  await page.locator('.main-art:visible').click()
  await page.locator('#inspect').click()
  await expect(page.locator('#fit')).toHaveText('155%')
  await page.locator('#more').click()
  await page.mouse.move(480, 320)
  await page.mouse.down()
  await page.mouse.move(780, 490, { steps: 4 })
  await page.mouse.up()
  await expect(page.locator('#pan img')).toHaveAttribute('style', /translate3d\(300px/)
  await page.locator('#fit').click()
  await expect(page.locator('#fit')).toHaveText('100%')
  await page.keyboard.press('Escape')
  await expect(page.locator('#lightbox')).not.toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('#art-title')).toHaveText(works.at(-1)!.title)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 })
  test('vertical gestures over the card, constrained canvas and fallback', async ({ page }) => {
    const cdp = await page.context().newCDPSession(page)
    const card = page.locator('.plaque')
    const canvas = page.locator('#world canvas')
    const dimensions = () => canvas.evaluate((c: HTMLCanvasElement) => [c.width, c.height])
    await expect(card).toBeVisible()
    const [w, h] = await dimensions()
    expect(w * h).toBeLessThanOrEqual(950000)
    await page.setViewportSize({ width: 390, height: 760 })
    await expect.poll(dimensions).toEqual([w, h])
    for (const [delta, stop] of [
      [-170, 1],
      [170, 0],
    ]) {
      const bounds = (await card.boundingBox())!
      const x = bounds.x + bounds.width / 2
      const y = bounds.y + bounds.height / 2
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + delta }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await expectStop(page, stop)
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(card).toBeVisible()
    }
    await canvas.evaluate((c: HTMLCanvasElement) =>
      c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(),
    )
    await expect.poll(() => canvas.evaluate((c: HTMLCanvasElement) => !!c.getContext('2d'))).toBe(true)
    await page.locator('#next').tap()
    await expect(card).toBeVisible()
    await expectStop(page, 1)
    await page.locator('#next').tap()
    await expectStop(page, 2)
    await page.locator('#next').tap()
    await expectStop(page, 3)
  })
  test('scroll the catalog and release the large image after zoom', async ({ page }) => {
    await page.locator('#menu').tap()
    await page.locator('.menu-links [data-action=collection]').tap()
    const work = page.locator('.art-card').last()
    await work.scrollIntoViewIfNeeded()
    await expect(work.locator('img')).toHaveAttribute('src', /^\/catalog\//)
    await work.tap()
    const zoom = page.locator('#pan img')
    await expect(zoom).not.toHaveAttribute('src', /.+/)
    await page.locator('#inspect').tap()
    await expect(zoom).toHaveAttribute('src', /^\/zoom\//)
    await page.locator('.leave-zoom').tap()
    await expect(zoom).not.toHaveAttribute('src', /.+/)
    await page.locator('.viewer-close').tap()
    await page.locator('.panel-close').tap()
    await expect(page.locator('.art-card')).toHaveCount(0)
  })
  test('touch swipe, menu, and landscape navigation', async ({ page }) => {
    const cdp = await page.context().newCDPSession(page)
    for (const [type, x] of [
      ['touchStart', 300],
      ['touchMove', 160],
      ['touchMove', 50],
      ['touchEnd', 0],
    ] as const) {
      await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 380 }] : [] })
    }
    await expectStop(page, 1)
    await page.locator('#menu').tap()
    await page.locator('.menu-links [data-action=collection]').tap()
    await page.locator('.art-card').first().tap()
    await page.locator('#inspect').tap()
    await page.locator('#more').tap()
    await page.locator('.leave-zoom').tap()
    await page.locator('.viewer-close').tap()
    await page.locator('.panel-close').tap()
    await page.setViewportSize({ width: 844, height: 390 })
    await page.locator('#next').tap()
    await expectStop(page, 2)
    await page.locator('#index').tap()
    await expect(page.locator('.room-grid')).toBeVisible()
  })
})

test('glass labels sit below the artwork and match the displayed work', async ({ page }) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    for (const [index, work] of works.entries()) {
      if (index === 0) await page.locator('#steps button').first().click()
      else await page.locator('#next').click()
      await expectStop(page, index)
      const plaque = page.locator('.plaque')
      await expect(plaque).toBeVisible()
      await expect(plaque).toContainText(work.title)
      const frame = await page.locator('.main-art:visible').boundingBox()
      const position = await plaque.boundingBox()
      expect(position!.y).toBeGreaterThan(frame!.y + frame!.height)
      await plaque.click()
      await expect(page.locator('aside.glass')).toContainText(work.artist)
      await page.locator('.reproduction').evaluate((img: HTMLImageElement) => img.decode())
      await expect
        .poll(() =>
          page.evaluate(() => {
            const bottom = document.querySelector('.reproduction')!.getBoundingClientRect().bottom
            const top = document.querySelector('.detail aside')!.getBoundingClientRect().top
            return top - bottom
          }),
        )
        .toBeGreaterThan(0)
      await page.keyboard.press('Escape')
    }
  }
})

test('group portrait has a second view and a sample price', async ({ page }) => {
  await page.locator('nav [data-action=collection]').click()
  await page.locator('.art-card').filter({ hasText: 'Group Portrait' }).click()
  await expect(page.locator('.meta')).toContainText('Sample price')
  await page.getByRole('button', { name: 'View with artist' }).click()
  await expect(page.locator('.reproduction')).toHaveAttribute('src', '/thumbs/6186.webp')
  await page.locator('#inspect').click()
  await expect(page.locator('#pan img')).toHaveAttribute('src', /6186.webp$/)
  await page.locator('.leave-zoom').click()
  await page.locator('#switch-photo').click()
  await expect(page.locator('.reproduction')).toHaveAttribute('src', '/thumbs/6185.webp')
})
test('reception opens onto the first artwork and returns through the wordmark', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#west')).toBeHidden()
  await expect(page.locator('#stage')).toHaveAttribute('inert', '')
  await page.locator('#browse').click()
  await expect(page.locator('.art-card')).toHaveCount(works.length)
  await page.locator('.panel-close').click()
  await page.locator('#enter-tour').click()
  await expect(page.locator('#reception')).toBeHidden()
  await expectStop(page, 0)
  await page.locator('header .wordmark').click()
  await expect(page.locator('#reception')).toBeVisible()
})

test('the reception arch reveals a moving gallery and clears after entry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('#wall-logo')).toHaveAttribute('src', '/studio/4ever-yung-logo-transparent.png')
  await expect(page.locator('#west')).toBeHidden()
  await page.locator('#enter-tour').click()
  await expect(page.locator('#stage')).toHaveCSS('clip-path', /^inset/)
  await expect(page.locator('#reception')).toBeHidden({ timeout: 7000 })
  await expect(page.locator('#stage')).toHaveCSS('clip-path', 'none')
  await expectStop(page, 0)
})

test('read the About book at reception and return to the desk', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#west')).toBeHidden()
  await page.locator('#desk-book').click()
  await expect(page.locator('#panel-title')).toHaveText('4Ever Yung')
  await page.locator('#forward-page').click()
  await expect(page.locator('#panel-title')).toHaveText('Percy Mathebula')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#panel-title')).toHaveText('The Art of Survival')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#forward-page')).toBeDisabled()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Escape')
  await expect(page.locator('#panel')).not.toBeVisible()
  await expect(page.locator('#desk-book')).toBeFocused()
})

test('reception host reacts to the book and respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('#west')).toBeHidden()
  await expect(page.locator('.host-pose')).toHaveCSS('animation-name', 'host-breath')
  await expect(page.locator('.host-head')).toHaveCSS('animation-name', 'host-settle')
  await page.locator('#desk-book').hover()
  await expect(page.locator('.host-neck')).not.toHaveCSS('transform', 'none')
  await page.locator('#desk-book').click()
  await expect(page.locator('.host-head')).toHaveCSS('animation-play-state', 'paused')
  await page.keyboard.press('Escape')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.host-pose')).toHaveCSS('animation-name', 'none')
  await expect(page.locator('.host-head')).toHaveCSS('animation-name', 'none')
})
