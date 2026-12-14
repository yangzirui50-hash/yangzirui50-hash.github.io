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
    assert.equal(await find('.hero-actions .primary-link').getAttribute('href'), '#projects')
    assert.equal(await find('.hero-actions .text-link').getAttribute('href'), '#gallery')
    assert.equal(await page.locator('a[download="Zane-Yang-Portfolio.pdf"]').count(), 3)
    const search = async term => {
      await page.keyboard.press('Control+k')
      await find('.quick-index input').fill(term)
      await page.keyboard.press('Enter')
    }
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
        await click('#projects .showcase-directory-toggle')
        await page.keyboard.press('End')
        assert((await page.evaluate(() => document.activeElement?.textContent)).includes('Dragon Universe'))
        await page.keyboard.press('Escape')
        await page.waitForFunction(() => document.activeElement?.matches('.showcase-directory-toggle'))
        await click('#projects .showcase-directory-toggle')
        await click('#projects .showcase-directory button:has-text("ZY Parallax")')
        await find('#projects [data-active="zy-parallax"][data-autoplay="false"]').waitFor()
        assert.equal(new URL(page.url()).hash, '#zy-parallax')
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
    if (width === 768) {
      // Hold just one half of a new pair. The visible work and labels must stay together.
      let release
      const gate = new Promise(resolve => { release = resolve })
      await page.route('**/vesper-ion-side.webp', async route => { await gate; await route.continue() }, {times:1})
      try {
        await click('.fold-surface .phase-choices button:has-text("Phase Form")')
        await find('.comparison-material [hidden] .comparison-after').evaluate(img => img.decode())
        assert.equal(await find('.fold-surface .phase-choices [aria-pressed=true]').textContent(), 'Iris Loop')
        const oldPair = page.locator('.comparison-material > div:not([hidden]) img')
        assert.equal(await oldPair.count(), 2)
        assert(await oldPair.evaluateAll(images => images.every(img => img.currentSrc.includes('/iris-'))))
      } finally {
        release()
      }
      await find('.comparison-before[src*="vesper-ion-side"]').waitFor()
      assert.equal(await find('.comparison-range').inputValue(), '72')
    }
    await page.goto(root + '#gallery-mtg')
    await find('.print-surface').waitFor()
    await click('.print-surface [role=tab]:has-text("参考盈亏")')
    await click('.print-exhibit [href="#mtg-vault"]')
    await click('.case-inline-link[href^="#gallery-mtg"]')
    await find('.print-surface[data-view="printings"]').waitFor()
    assert.equal(await find('.comparison-range').inputValue(), '50')
    await page.goBack()
    await find('.case-feature[data-project="mtg-vault"]').waitFor()
    await page.goBack()
    await find('.print-surface[data-view="pnl"]').waitFor()
    await search('MTG Vault')
    await page.waitForURL('**/#mtg-vault')
    await page.goto(root + '#gallery-flow?shape=wings&strength=94&color=solar&t=13.2')
    await find('.vg-live[data-palette="solar"][data-running="false"]').waitFor()
    assert.equal(await find('.vg-intensity input').inputValue(), '94')
    if (width === 390) {
      const still = () => find('.flux-field[data-painted=true]').evaluate(c => c.toDataURL())
      const before = await still()
      await click('.vg-parameters-toggle')
      const controls = await find('.vg-live-reset').boundingBox()
      assert(controls && controls.y + controls.height <= page.viewportSize().height)
      await click('.vg-parameters-toggle')
      assert.equal((await still()) === before, true, 'Opening the panel must preserve the paused artwork')
    }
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
    for (const [term, id] of [['Blender','skill-blender'], ['ThreeJS','skill-threejs'], ['Three.js','skill-threejs']]) {
      await search(term)
      await find('#skills-1[open] #' + id + '[data-located]:focus').waitFor()
    }

    const integrity = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map(e => e.id)
      const missing = [...document.querySelectorAll('a[href^="#"]')].filter(a =>
        !document.getElementById(decodeURIComponent(a.hash.slice(1).split('?', 1)[0]))).map(a => a.hash)
      return { overflow:document.documentElement.scrollWidth > innerWidth + 1,
        duplicateIds:ids.length !== new Set(ids).size, missing }
    })
    assert.deepEqual(integrity, {overflow:false, duplicateIds:false, missing:[]})
    assert.deepEqual(heavy, [], 'Unexpected video or 3D prefetch')
    if (width === 390) {
      const download = page.waitForEvent('download')
      await click('.header-pdf')
      const saved = await download
      const original = await readFile('public/media/Zane-Yang-Portfolio.pdf')
      assert((await readFile(await saved.path())).equals(original), 'PDF download mismatch')
    }
    await page.close()
    console.log('Preview passed at', width + 'px')
  }
  // Check a genuine first visit with motion enabled, including the short-phone fold.
  const mobile = await browser.newPage({viewport:{width:375,height:667},hasTouch:true,isMobile:true,reducedMotion:'no-preference'})
  mobile.on('pageerror', error => issues.push(error.message))
  mobile.setDefaultTimeout(10000)
  await mobile.goto(root + '#projects')
  await mobile.locator('#projects [data-running="true"]').waitFor()
  const guide = await mobile.locator('.case-gallery-link').boundingBox()
  assert(guide && guide.y + guide.height <= 667)
  await mobile.locator('#projects .showcase-next').tap()
  await mobile.locator('#projects [data-active="zy-parallax"][data-autoplay="false"]').waitFor()
  await mobile.locator('#projects .showcase-play').tap()
  await mobile.locator('#projects [data-running="true"]').waitFor()
  assert.equal(new URL(mobile.url()).hash, '#projects')
  await mobile.close()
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
