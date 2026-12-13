import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

// Test the files that will be published. No dev server, account, or external API.
const server = await preview({ preview:{ port:0, host:'127.0.0.1', open:false } })
const root = server.resolvedUrls.local[0]
const issues = []
let browser
try {
  const executablePath = process.env.CHROME_PATH
  browser = await chromium.launch(executablePath ? { executablePath } :
    { channel:process.platform === 'win32' ? 'msedge' : 'chrome' })

  for (const width of [390, 768, 1440]) {
    const page = await browser.newPage({
      viewport:{ width, height:width === 390 ? 844 : 900 }, reducedMotion:'reduce', hasTouch:width < 900,
    })
    page.setDefaultTimeout(10000)
    page.on('pageerror', error => issues.push(error.message))
    page.on('response', r => { if (r.status() >= 400) issues.push(r.status() + ' ' + r.url()) })
    const heavy = []
    page.on('request', r => {
      if (/\.mp4$|\.glb$|\.hdr$|phaseViewer-|three-core-/.test(r.url())) heavy.push(r.url())
    })
    const find = selector => page.locator(selector).first()
    const click = selector => find(selector).click()
    await page.goto(root + '#mtg-vault')
    await find('.case-feature[data-project="mtg-vault"]').waitFor()
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.locator('video,.phase-preview-surface canvas').count(), 0)
    for (const selector of ['.case-pair', '.case-phone']) {
      const cover = find('.project-visual')
      await find(selector).waitFor()
      const result = await cover.evaluate(async node => {
        await Promise.all([...node.querySelectorAll('img')].map(img => img.decode()))
        const r = node.getBoundingClientRect()
        const images = [...node.querySelectorAll('img')].map(img => img.getBoundingClientRect())
        return r.width > r.height && images.every(i => i.width > 0 && i.top >= r.top - 1 &&
          i.bottom <= r.bottom + 1 && i.left >= r.left - 1 && i.right <= r.right + 1)
      })
      assert(result, 'Check the project cover layers at ' + width + 'px: ' + selector)
      if (selector === '.case-pair') {
        await click('.case-gallery-link')
        await click('.vault-chapters button:last-child')
        await find('.vault-enlarge img').evaluate(img => img.decode())
        await page.keyboard.press('Escape')
        await page.waitForFunction(() => document.activeElement?.matches('.case-gallery-link'))
        await click('#projects [aria-label="下一项"]')
      }
    }
    await click('.case-site-link')
    await find('.flux-field[data-painted="true"]').waitFor()
    await click('.vg-live-actions [aria-haspopup]')
    await find('.flow-time input').fill('17.5')
    await page.waitForFunction(() => document.querySelector('.flow-time output')?.value === '17.5 s')
    await page.keyboard.press('Escape')
    await page.goto(root + '#gallery-fold?work=iris&angle=side&split=72')
    await find('.comparison-before[src*="iris-ion-side"]').waitFor()
    assert.equal(await find('.comparison-range').inputValue(), '72')
    await page.goto(root + '#gallery-mtg')
    await find('.print-surface').waitFor()
    await page.goto(root + '#gallery-flow?shape=wings&strength=94&color=solar&t=13.2')
    await find('.vg-live[data-palette="solar"][data-running="false"]').waitFor()
    assert.equal(await find('.vg-intensity input').inputValue(), '94')
    assert.equal(await page.evaluate(() => localStorage.getItem('zane-portfolio-palette')), null)
    await click('.vg-live-actions [aria-haspopup]')
    await page.waitForFunction(() => document.querySelector('.flow-time output')?.value === '13.2 s')
    if (width === 390) {
      await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value:undefined, configurable:true }))
      await click('.flow-dialog .showcase-share')
      const url = await find('.showcase-share-dialog[open] input').inputValue()
      assert(url.includes('strength=94&t=13.2'))
      await page.keyboard.press('Escape')
      await page.waitForFunction(() => document.activeElement?.matches('.flow-dialog .showcase-share'))
      await find('.flow-time input').fill('32.5')
      await page.waitForFunction(() => document.querySelector('.flow-time output')?.value === '32.5 s')
      await find('.flow-dialog[open] canvas').waitFor()
    }
    await page.keyboard.press('Escape')
    await page.keyboard.press('Control+k')
    await find('.quick-index input').fill('Blender')
    await page.keyboard.press('Enter')
    await find('#skills-1[open]').waitFor()

    const integrity = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map(e => e.id)
      const missing = [...document.querySelectorAll('a[href^="#"]')].filter(a =>
        !document.getElementById(decodeURIComponent(a.hash.slice(1)))).map(a => a.hash)
      return { overflow:document.documentElement.scrollWidth > innerWidth + 1,
        duplicateIds:ids.length !== new Set(ids).size, missing }
    })
    assert.deepEqual(integrity, {overflow:false, duplicateIds:false, missing:[]})
    assert.deepEqual(heavy, [], 'Unexpected video or 3D prefetch')
    if (width === 390) {
      const download = page.waitForEvent('download')
      await click('.folio-download')
      const saved = await download
      const original = await readFile('public/media/Zane-Yang-Portfolio.pdf')
      assert((await readFile(await saved.path())).equals(original), 'PDF download mismatch')
    }
    await page.close()
    console.log('Preview passed at', width + 'px')
  }
  const fallback = await browser.newPage({javaScriptEnabled:false})
  await fallback.goto(root)
  await fallback.locator('.static-folio a[href$=".pdf"]').waitFor({ timeout:5000 })
  assert.equal(await fallback.locator('.static-folio a[href$=".mp4"]').count(), 1)
  await fallback.close()
  assert.deepEqual(issues, [])
} finally {
  await browser?.close()
  await server.close()
}
