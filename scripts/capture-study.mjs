// Run from the project root with node scripts/capture-study.mjs.
// Only the public portfolio is rendered. A new, empty browser profile is used for each view.
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const scenes = [
  { name: 'home', id: 'top', ready: '.phase-cover', edge: 720 },
  { name: 'projects', id: 'projects', ready: '.case-vault img', edge: 720 },
  { name: 'gallery', id: 'gallery', ready: '.vg-live [data-painted=true]', edge: 640 },
]
const output = 'public/media/studies'
await mkdir(output, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', hmr: false, watch: null, port: 0 }, logLevel: 'error' })
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH }
  : { channel: process.platform === 'win32' ? 'msedge' : 'chrome' })

async function capture({ id, name, ready }, palette, width) {
  const height = width === 1440 ? 900 : width === 390 ? 844 : 1024
  const page = await browser.newPage({
    viewport: { width, height }, reducedMotion: 'reduce', locale: 'zh-CN',
    // Keep a CSS-pixel viewport. Mobile browser chrome emulation can resize
    // the canvas between compositing and taking a clipped CDP screenshot.
    deviceScaleFactor: 1, hasTouch: width <= 900,
  })
  try {
    await page.addInitScript(theme => localStorage.setItem('zane-portfolio-palette', theme), palette)
    await page.goto(server.resolvedUrls.local[0] + '#' + id)
    await page.locator('#' + id).evaluate(node => node.scrollIntoView({ behavior: 'instant' }))
    await page.locator(ready).first().waitFor({ state: 'visible', timeout: 10000 })
    await page.evaluate(async selector => {
      await document.fonts.ready
      const node = document.querySelector(selector)
      if (node instanceof HTMLImageElement) await node.decode()
    }, ready)
    await page.waitForTimeout(450)
    // Keep the real navigation and the selected chapter. Exclude the next chapter.
    const clip = await page.locator('#' + id).evaluate(node => ({
      x: 0, y: scrollY, width: innerWidth, height: Math.min(innerHeight, Math.ceil(node.getBoundingClientRect().bottom)), scale: 1,
    }))
    const session = await page.context().newCDPSession(page)
    await session.send('Emulation.setScrollbarsHidden', { hidden: true })
    const { data } = await session.send('Page.captureScreenshot', {
      format: 'webp', quality: 88, fromSurface: true, captureBeyondViewport: false, clip,
    })
    if (id === 'gallery') {
      // Check the screenshot itself. A painted worker canvas can still be
      // missing from a headless browser's composited surface.
      const visible = await page.locator(ready).first().evaluate(async (node, encoded) => {
        const image = new Image()
        image.src = 'data:image/webp;base64,' + encoded
        await image.decode()
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        const { x, y, width, height } = node.getBoundingClientRect()
        ctx.drawImage(image, x + width / 4, y + height / 4, width / 2, height / 2, 0, 0, 32, 32)
        return ctx.getImageData(0, 0, 32, 32).data.some((value, i) => i % 4 !== 3 && value > 100)
      }, data)
      if (!visible) throw new Error(`Missing Vector Bloom at ${width} px in ${palette}`)
    }
    const file = `${output}/${name}-${palette}-${width}.webp`
    await writeFile(file, data, 'base64')
    console.log(file)
  } finally {
    await page.close()
  }
}

try {
  await server.listen()
  for (const scene of scenes) {
    for (const palette of ['ion', 'solar']) {
      for (const width of [390, 768, 1440, scene.edge, scene.edge + 1]) {
        await capture(scene, palette, width)
      }
    }
  }
} finally {
  await browser.close()
  await server.close()
}
