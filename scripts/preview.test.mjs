import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

// Test the files that will be published. No dev server, account, or external API.
const server = await preview({ preview:{ port:0, host:'127.0.0.1', open:false } })
const root = server.resolvedUrls.local[0]
const issues = []
const movieUrl = file => new URL('projects/mtg-vault/media/' + file + '.mp4?v=classic2', root).href
const movieLinks = async locator => (await locator.evaluateAll(links => links.map(link => link.href)))
  .filter(href => new URL(href).pathname.endsWith('.mp4'))

// Sample the first frame after activation. A later locator wait would hide stale markers.
async function search(page, term, chapter, action = 'keyboard') {
  await page.keyboard.press('Control+k')
  await page.locator('.quick-index input').fill(term)
  await page.evaluate(kind => {
    window.firstSearchFrame = null
    document.querySelector('.quick-index').addEventListener(kind, () => {
      requestAnimationFrame(() => {
        const links = [...document.querySelectorAll('#main-navigation a')]
        const underlined = link => {
          const line = getComputedStyle(link, '::after')
          return line.content !== 'none' && line.display !== 'none' && line.opacity !== '0' &&
            (line.transform === 'none' || new DOMMatrix(line.transform).a >= 0.99)
        }
        window.firstSearchFrame = {
          current:links.filter(a => a.matches('[aria-current="location"]')).map(a => a.hash),
          lines:links.filter(underlined).map(a => a.hash),
          marked:document.querySelector('[data-located]')?.id ?? '',
        }
      })
    }, { once:true, capture:true })
  }, action === 'keyboard' ? 'keydown' : 'click')
  const result = page.locator('.quick-index [role=option]').first()
  if (action === 'tap') await result.tap()
  else if (action === 'click') await result.click()
  else await page.keyboard.press('Enter')
  const frame = await page.waitForFunction(() => window.firstSearchFrame)
  const expected = chapter ? ['#' + chapter] : []
  const marked = ['about','capabilities'].includes(chapter) ? decodeURIComponent(new URL(page.url()).hash.slice(1)) : ''
  assert.deepEqual(await frame.jsonValue(), { current:expected, lines:expected, marked }, term + ' first frame')
}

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
      if (/\.(mp4|glb|bin|hdr)$|phase(?:Viewer|Renderer|Worker|Loaders)-|three-core-/.test(new URL(r.url()).pathname)) heavy.push(r.url())
    })
    const find = selector => page.locator(selector).first()
    const click = selector => find(selector).click()
    await page.goto(root + '#mtg-vault')
    await find('.case-feature[data-project="mtg-vault"]').waitFor()
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await find('.hero-actions .primary-link').getAttribute('href'), '#projects')
    assert.equal(await find('.hero-actions .text-link').getAttribute('href'), '#gallery')
    assert.equal(await page.locator('a[download="Zane-Yang-Portfolio.pdf"]').count(), 3)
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
        await click('.vault-chapters button:nth-child(2)')
        const guideRange = find('.vault-surface .comparison-range')
        await guideRange.press('ArrowRight')
        assert.equal(await guideRange.inputValue(), '51')
        assert.equal(new URL(page.url()).hash, '#mtg-vault', 'Comparing inside a guide should not leave the guide')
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
    const site = find('[data-project="zy-parallax"]')
    assert.match(await site.locator('.case-name').innerText(), /个人作品集网站/)
    assert.match(await site.locator('.case-edition').innerText(), /独立设计与开发/)
    assert.deepEqual(await site.locator('.project-visual img').evaluateAll(images =>
      images.map(img => img.naturalWidth > img.naturalHeight)), [true, false, false])
    assert.deepEqual(await site.locator('.case-site a').evaluateAll(links =>
      links.map(a => a.getAttribute('href'))), ['#gallery-flow?lab=process', 'https://github.com/yangzirui50-hash/yangzirui50-hash.github.io'])
    assert.equal(await site.locator('.case-open-source').getAttribute('target'), '_blank')
    await click('.case-site-link .project-visual')
    await find('.device-study[open] .study-body').waitFor()
    for (const [i, size] of ['desktop', 'tablet', 'phone'].entries()) {
      await page.locator('.study-devices button').nth(i).click()
      assert.equal(await find('.study-body').getAttribute('data-device'), size)
    }
    await click('.study-scenes button:nth-child(2)')
    assert.equal(await find('.study-body').getAttribute('data-scene'), 'projects')
    await click('.study-mode button:last-child')
    for (const width of [720, 721]) {
      await click('.study-breaks button:has-text("' + width + ' px")')
      await find('.study-photo img[src$="-' + width + '.webp"]').evaluate(img => img.decode())
    }
    await page.keyboard.press('Escape')
    await find('.case-site-link:focus').waitFor()
    await page.waitForURL(root + '#zy-parallax')
    await click('.case-open-gallery')
    await find('.lab-plate[data-rendered=process][data-position="0"]').waitFor()
    // Reduced motion keeps the first frame available for manual exploration.
    await find('.process-play[aria-label="播放创作过程"]').waitFor()
    await click('.lab-guide button')
    await find('.lab-plate[data-position="2"]').waitFor()
    assert.match(page.url(), /stage=2000/)
    await page.keyboard.press('Escape')
    await page.waitForURL(root + '#zy-parallax')
    await find('.case-open-gallery:focus').waitFor()
    await click('#main-navigation a[href="#gallery"]')
    await find('.flux-field[data-painted="true"]').waitFor()
    await click('.vg-live-actions [aria-haspopup]')
    await find('.flow-time input').fill('17.5')
    await page.waitForFunction(() => document.querySelector('.flow-time output')?.value === '17.5 s')
    await page.keyboard.press('Escape')
    await click('.vg-lab-trigger')
    await find('.lab-plate[data-rendered=process]').waitFor()
    await click('.lab-reload')
    await click('.process-track button:first-of-type')
    await find('.lab-plate[data-rendered=process][data-position="0"]').waitFor()
    await find('.process-rule input').fill('1530')
    await find('.lab-plate[data-position="1.53"]').waitFor()
    await click('.process-track button:last-child')
    await find('.lab-plate[data-position="4"]').waitFor()
    await click('.lab-modes [data-mode=mesh]')
    await find('.lab-plate[data-rendered=mesh]').waitFor()
    assert.equal(await find('[aria-label="定格时刻"]').inputValue(), '17.5')
    assert.match(page.url(), /lab=mesh/)
    const layers = find('.lab-plate')
    assert(await layers.evaluate(node => {
      const [a, b] = [...node.querySelectorAll('canvas')]
      return a.width > 150 && a.width === b.width && a.height === b.height && a.toDataURL() !== b.toDataURL()
    }))
    await click('.lab-modes button:nth-child(2)')
    await find('.lab-range').fill('70')
    await find('.lab-range').press('ArrowRight')
    assert.equal(await find('.lab-range').inputValue(), '71')
    await page.keyboard.press('Escape')
    await click('.vg-lab-trigger')
    await find('.lab-plate[data-rendered=depth]').waitFor()
    assert.equal(await find('.lab-range').inputValue(), '71')
    await click('.lab-modes [data-mode=tracks]')
    await find('.lab-plate[data-rendered=tracks]').waitFor()
    await find('.lab-range').fill('81')
    await click('.lab-modes [data-mode=mesh]')
    assert.equal(await find('.lab-range').inputValue(), '50')
    await click('.lab-modes [data-mode=tracks]')
    assert.equal(await find('.lab-range').inputValue(), '81')
    await click('.lab-tracking button:has-text("选取粒子")')
    await find('.lab-pick circle').waitFor({state:'attached'})
    await find('.lab-pick').click({position:{x:8,y:8}})
    assert.equal(await find('.lab-tracking output').textContent(), '#049')
    assert.match(await find('.lab-pick span').textContent(), /附近没有/)
    await page.keyboard.press('Escape')
    await find('.lab-tracking button:focus').waitFor()
    await click('.lab-tracking button:has-text("换一颗")')
    assert.notEqual(await find('.lab-tracking output').textContent(), '#049')
    await click('.lab-apply button:first-child')
    await find('.lab-plate[data-rendered=depth]').waitFor()
    assert.equal(await find('.lab-range').inputValue(), '71')
    await page.keyboard.press('Escape')
    await find('.vg-lab-trigger:focus').waitFor()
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
    // Explicitly return the project carousel from ZY Parallax to MTG Vault.
    // Changing the gallery alone should never select a different project.
    await page.goto(root + '#mtg-vault')
    await find('.case-feature[data-project="mtg-vault"]').waitFor()
    await page.goto(root + '#gallery-mtg?image=printings&split=63')
    await find('.print-surface[data-view="printings"]').waitFor()
    const caseUrl = root + 'projects/mtg-vault/'
    const entry = '#gallery .vault-case-link'
    const project = '#projects .vault-case-link'
    for (const selector of [entry, project]) {
      assert.equal(await find(selector).textContent(), '查看项目案例')
      assert.equal(await find(selector).evaluate(a => a.href), caseUrl)
    }
    assert.equal(await page.locator('.print-exhibit a,.case-feature[data-project=mtg-vault] a').count(), 3)
    assert.equal(await find('.case-demo').evaluate(a => a.href), caseUrl + '#demo')
    assert.match(await find('.case-facts').innerText(), /分批核算/)
    assert.match(await find('.case-facts').innerText(), /1,000 元.*800 元.*200 元/)
    assert.match(await find('.case-gallery-link').innerText(), /界面导览/)
    const modes = page.locator('.print-toolbar .exhibition-switch button')
    assert.deepEqual(await modes.allTextContents(), ['卡面对照', '卡展短片00:48'])
    await find('.print-pair input').press('ArrowRight')
    assert.equal(new URL(page.url()).hash, '#gallery-mtg?image=printings&split=64')
    // Shared film URLs show the poster without starting an MP4 download.
    const galleryHash = '#gallery-mtg?image=film&split=64'
    await page.goto(root + galleryHash)
    const player = find('.print-cinema video')
    await player.waitFor()
    assert.equal(await player.evaluate(v => v.src), movieUrl('gallery'))
    assert.equal(await player.evaluate(v => v.poster), movieUrl('gallery').replace('.mp4', '.webp'))
    assert.equal(await player.evaluate(v => v.paused && v.playsInline && v.controls && v.preload === 'none'), true)
    const bounds = await player.boundingBox()
    const surface = await find('.print-surface').boundingBox()
    const toolbar = await find('.print-toolbar').boundingBox()
    assert(bounds && surface && toolbar && bounds.width >= surface.width - 1 && bounds.y >= toolbar.y + toolbar.height - 1)
    assert.equal(await player.locator('track').count(), 2)
    assert.deepEqual(await page.locator('.print-chapters button').allTextContents(), [
      '00:00黑莲花', '00:06撒拉天使', '00:12时间行走', '00:18黑暗祭礼',
      '00:24西瓦巨龙', '00:30天堂鸟', '00:36五色同展', '00:43回到卡册',
    ])
    await click(entry)
    await page.waitForURL(caseUrl)
    await find('#return').waitFor()
    assert.equal(await find('#return').evaluate(a => a.hash), galleryHash)
    await click('.jump a[href="#engineering"]')
    await page.waitForURL(caseUrl + '#engineering')
    await page.reload()
    assert.equal(await find('#return').evaluate(a => a.hash), galleryHash)
    if (width === 768) {
      // Model a browser reloading a new fragment before its hashchange callback.
      await page.evaluate(() => history.replaceState(null, ''))
      await page.reload()
      assert.equal(await find('#return').evaluate(a => a.hash), galleryHash)
      assert.equal(await find('#origin-label').textContent(), '视觉画廊')
    }
    await click('#return')
    await player.waitFor()
    assert.equal(new URL(page.url()).hash, galleryHash)
    await modes.last().press('ArrowLeft')
    assert.equal(await find('.print-pair input').inputValue(), '64')
    assert.equal(await modes.first().getAttribute('aria-pressed'), 'true')
    await page.goto(root + '#gallery-mtg?image=pair&split=35')
    await page.waitForFunction(() => document.querySelector('.print-pair input')?.value === '35')
    assert.equal(await modes.first().getAttribute('aria-pressed'), 'true')

    // Older QR codes and saved links can still open their dedicated screenshots.
    for (const [view, shot] of [['pnl','mtg-pnl'], ['overview','mtg-overview']]) {
      await page.goto(root + '#gallery-mtg?image=' + view + '&split=50')
      await click('.print-surface[data-view="' + view + '"] .print-preview')
      await find('.vault-enlarge img[src*="' + shot + '"]').waitFor()
      await page.keyboard.press('Escape')
      await page.waitForFunction(() => !document.querySelector('.case-film'))
    }
    await page.goto(root + '#mtg-vault')
    await click(project)
    await page.waitForURL(caseUrl)
    assert.equal(await find('#return').evaluate(a => a.hash), '#mtg-vault')
    await page.goBack()
    await find('.case-feature[data-project="mtg-vault"]').waitFor()
    assert.equal(new URL(page.url()).hash, '#mtg-vault')
    await search(page, 'Alpha 经典卡展', 'gallery')
    await player.waitFor()
    assert.equal(new URL(page.url()).hash, '#gallery-mtg?image=film&split=50')
    assert(await player.evaluate(v => v.paused))
    await search(page, '印次', 'gallery')
    await page.waitForURL(root + '#gallery-mtg')
    await find('.print-pair').waitFor()
    assert.equal(await find('.print-pair input').inputValue(), '50')
    await search(page, 'MTG Vault', 'projects', width === 1440 ? 'click' : 'tap')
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
      const download = page.waitForEvent('download')
      await click('.vg-live-actions .flow-save')
      const image = await download
      assert.match(image.suggestedFilename(), /^ZY-Vector-Bloom-wings-solar-\d+\.png$/)
      const png = await readFile(await image.path())
      assert.equal(png.readUInt32BE(0), 0x89504e47)
      const longest = Math.max(png.readUInt32BE(16), png.readUInt32BE(20))
      assert(longest >= 2100 && longest <= 2560, 'PNG should use the high-resolution export buffer')
      assert.equal((await still()) === before, true, 'Export must not alter the live frame')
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
    if (width === 1440) await find('nav [href="#gallery"]').hover()
    for (const [term, id] of [['Blender','skill-blender'], ['ThreeJS','skill-threejs'], ['Three.js','skill-threejs']]) {
      await search(page, term, 'capabilities')
      await find('#skills-1[open] #' + id + '[data-located]:focus').waitFor()
    }
    if (width === 390) {
      await page.waitForFunction(() => getComputedStyle(document.documentElement).overscrollBehaviorY === 'none')
      await page.mouse.wheel(0, -6000)
      await page.waitForFunction(() => scrollY < 2 && !document.querySelector('#main-navigation [aria-current]'))
      await search(page, 'Three.js', 'capabilities')
      await page.waitForFunction(() => document.activeElement?.id === 'skill-threejs')
      const row = await find('#skill-threejs').boundingBox()
      assert(row && row.y >= 94 && row.y + row.height <= 844)
      await page.keyboard.press('Home')
      await page.waitForFunction(() => scrollY < 2 && getComputedStyle(document.documentElement).overscrollBehaviorY === 'auto')
    }
    await search(page, '杨梓睿', 'about')
    await search(page, '联系方式', 'contact')

    // Verify both public destinations without requiring either service to be online.
    await search(page, 'Palette Lab', 'projects', width === 1440 ? 'click' : 'tap')
    await page.waitForURL(root + '#palette-lab')
    const palette = page.locator('.case-feature[data-project="palette-lab"]')
    for (const href of ['https://palette-lab.3476554092.workers.dev/', 'https://github.com/yangzirui50-hash/palette-lab']) {
      await palette.locator('a[target="_blank"][href="' + href + '"]').first().waitFor()
    }
    await palette.locator('a[href="#gallery-palette"]').click()
    await page.waitForURL(root + '#gallery-palette')
    const study = page.locator('.color-study')
    await study.getByRole('button', { name:'日冕橙', exact:true }).click()
    await page.waitForURL(root + '#gallery-palette?sample=solar')
    const swatches = study.locator('button[data-swatch]')
    await swatches.filter({ hasText:'#C89759' }).waitFor()
    assert.equal(await swatches.count(), 6)
    await study.locator('a[href="#palette-lab"]').click()
    await page.waitForURL(root + '#palette-lab')
    await palette.waitFor()
    await search(page, '光谱取样', 'gallery')
    await page.waitForURL(root + '#gallery-palette')
    await study.waitFor()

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
    // Check gallery navigation without asking CI to load the portrait's WebGL viewer.
    await page.route('**/projects/qiaocheng/**', route => route.request().isNavigationRequest()
      ? route.fulfill({ contentType:'text/html', body:'<!doctype html>' }) : route.continue())
    assert.equal(await page.locator('#projects .showcase-directory button').filter({ hasText:/乔澄|Qiao Cheng/i }).count(), 0)
    assert.equal(await page.locator('#gallery .showcase-directory button:has-text("乔澄")').count(), 1)
    const portrait = page.locator('#gallery [data-active="qiaocheng"] .character-enter')
    await page.goto(root + '#qiaocheng')
    await portrait.waitFor()
    await page.goto(root + '#gallery')
    await portrait.waitFor({ state:'detached' })
    const portraitTab = page.locator('#gallery .showcase-index button:has-text("乔澄")')
    await portraitTab.waitFor()
    await portraitTab.click()
    await page.waitForURL(root + '#gallery-qiaocheng')
    await portrait.waitFor()
    await page.goto(root + '#palette-lab')
    await search(page, '乔澄', 'gallery')
    await page.waitForURL(root + '#gallery-qiaocheng')
    await portrait.click()
    await page.waitForURL(root + 'projects/qiaocheng/')
    await page.close()
    console.log('Preview passed at', width + 'px')
  }
  // Check a genuine first visit with motion enabled, including the short-phone fold.
  const mobile = await browser.newPage({viewport:{width:375,height:667},hasTouch:true,isMobile:true,reducedMotion:'no-preference'})
  mobile.on('pageerror', error => issues.push(error.message))
  mobile.setDefaultTimeout(10000)
  await mobile.goto(root)
  await mobile.locator('#projects').evaluate(section => section.scrollIntoView({ behavior:'instant' }))
  await mobile.locator('#projects [data-running="true"]').waitFor()
  await mobile.locator('#main-navigation a[href="#projects"]').tap()
  await mobile.locator('#projects [data-active="mtg-vault"][data-autoplay="false"]').waitFor()
  await mobile.reload()
  await mobile.locator('#projects [data-active="mtg-vault"][data-autoplay="false"]').waitFor()
  const guide = await mobile.locator('.case-gallery-link').boundingBox()
  assert(guide && guide.y + guide.height <= 667)
  const demo = await mobile.locator('.case-demo').boundingBox()
  assert(demo && demo.y > 0 && demo.y + demo.height <= 667)
  await mobile.locator('#projects .showcase-next').tap()
  await mobile.locator('#projects [data-active="zy-parallax"][data-autoplay="false"]').waitFor()
  await mobile.locator('.header-palette [data-tone="solar"]').tap()
  const siteScreens = mobile.locator('.showcase-slide .case-site img')
  await siteScreens.first().waitFor()
  assert.deepEqual(await siteScreens.evaluateAll(async images => {
    await Promise.all(images.map(img => img.decode()))
    return images.map(img => img.currentSrc.includes('solar'))
  }), [true, true, true])
  await mobile.locator('.header-palette [data-tone="ion"]').tap()
  await mobile.locator('#projects .showcase-play').tap()
  await mobile.locator('#projects [data-running="true"]').waitFor()
  assert.equal(new URL(mobile.url()).hash, '#projects')
  await mobile.locator('#main-navigation a[href="#projects"]').tap()
  await mobile.locator('#projects [data-active="mtg-vault"][data-autoplay="false"]').waitFor()
  await mobile.locator('#projects .showcase-prev').tap()
  const planned = mobile.locator('#projects [data-reserved]')
  await planned.waitFor()
  assert((await planned.boundingBox()).height < 160, 'The planned project is a compact entry')
  await search(mobile, 'GitHub Pages', 'projects', 'tap')
  await mobile.waitForURL('**/#zy-parallax')
  await search(mobile, 'Blender', 'capabilities', 'tap')
  await search(mobile, 'Vector Bloom', 'gallery')
  await search(mobile, 'Iris Loop', '')
  // With normal motion a tap during the initial multi-screen scroll could
  // interrupt it before the new figures were visible.
  await mobile.setViewportSize({ width:360, height:740 })
  await mobile.goto(root + 'projects/mtg-vault/#demo')
  assert.equal(await mobile.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto')
  await mobile.locator('[data-amount="800"]').tap()
  assert(await mobile.locator('#explanation').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight))
  for (const [width,height] of [[375,667],[320,568]]) {
    await mobile.setViewportSize({width,height})
    await mobile.goto(root + 'projects/mtg-vault/#demo')
    await mobile.locator('[data-amount="800"]').tap()
    for (const part of ['#today', '#past', '#explanation']) {
      const box = await mobile.locator(part).boundingBox()
      assert(box && box.y >= 0 && box.y + box.height <= height + 1, part + ' outside ' + width + 'px trial')
    }
  }
  await mobile.close()
  // Keyboard focus must not leave the navigation pinned to the previous hash.
  const keyboard = await browser.newPage({ viewport:{width:1366,height:768}, reducedMotion:'reduce' })
  keyboard.setDefaultTimeout(9000)
  await keyboard.goto(root + '#gallery-flow')
  await keyboard.locator('.vg-live-reset').focus()
  await keyboard.keyboard.press('Tab')
  await keyboard.locator('#projects :focus').waitFor()
  await keyboard.locator('#main-navigation [href="#projects"][aria-current]').waitFor()
  await keyboard.keyboard.press('Shift+Tab')
  await keyboard.locator('#main-navigation [href="#gallery"][aria-current]').waitFor()
  await keyboard.keyboard.press('Control+k')
  await keyboard.locator('.quick-index input').fill('曲面骨架')
  await keyboard.keyboard.press('Enter')
  await keyboard.locator('.lab-plate[data-status=ready][data-study=mesh]').waitFor()
  await keyboard.keyboard.press('Escape')
  await keyboard.locator('.vg-lab-trigger:focus').waitFor()
  await keyboard.keyboard.press('Control+k')
  await keyboard.locator('.quick-index input').fill('时间轴')
  await keyboard.keyboard.press('Enter')
  await keyboard.locator('.lab-plate[data-rendered=process]').waitFor()
  await keyboard.keyboard.press('Escape')
  await keyboard.goto(root + '#gallery-flow?shape=wings&color=ion&strength=86&t=8.6&lab=tone&split=100')
  await keyboard.locator('.lab-plate[data-rendered=tone]').waitFor()
  await keyboard.locator('.lab-range').fill('34')
  await keyboard.locator('.lab-apply button:first-child').click()
  assert.equal(await keyboard.locator('.lab-range').inputValue(), '100')
  await keyboard.locator('.lab-apply button:last-child').click()
  await keyboard.locator('html[data-palette=solar] .vg-live[data-running=false]').waitFor()
  assert.match(keyboard.url(), /color=solar/)
  await keyboard.keyboard.press('Control+k')
  await keyboard.locator('.quick-index input').fill('写入冲突')
  await keyboard.keyboard.press('Enter')
  await keyboard.waitForURL(root + 'projects/mtg-vault/#conflict')
  await keyboard.locator('[aria-controls="conflict"][aria-pressed="true"]').waitFor()
  await keyboard.locator('#conflict:visible').waitFor()
  await keyboard.locator('#return').click()
  await keyboard.waitForURL(root + '#mtg-vault')
  await keyboard.close()
  // Avoid depending on proprietary video codecs in CI. The site must work
  // without fetching any MP4 until the visitor asks to play one.
  const dossier = await browser.newPage({ viewport:{width:390,height:844}, reducedMotion:'reduce' })
  dossier.setDefaultTimeout(10000)
  dossier.on('pageerror', error => issues.push(error.message))
  const idleMovies = []
  dossier.on('request', r => { if (new URL(r.url()).pathname.endsWith('.mp4')) idleMovies.push(r.url()) })
  const publicCase = root + 'projects/mtg-vault/'
  await dossier.goto(root)
  await dossier.locator('.hero-actions .primary-link').click()
  await dossier.locator('#projects .case-demo').click()
  await dossier.waitForURL(publicCase + '#demo')
  await dossier.locator('[data-amount="800"]').click()
  assert.equal(await dossier.locator('#past').textContent(), '+¥400')
  assert.match(await dossier.locator('#explanation').innerText(), /各增加 200 元/)
  assert(await dossier.locator('#explanation').evaluate(e => e.getBoundingClientRect().bottom <= innerHeight))
  await dossier.locator('#return').click()
  await dossier.waitForURL(root + '#mtg-vault')
  await dossier.locator('#projects [data-active="mtg-vault"][data-autoplay="false"]').waitFor()
  await dossier.goto(publicCase)
  // Swap physical positions, wrap at the first card and navigate the art without
  // leaving the case study. Decode both resources after each selection.
  const front = dossier.locator('#cards .front')
  const lightbox = dossier.locator('#art-dialog')
  assert.equal(await front.locator('img').getAttribute('alt'), 'Black Lotus')
  await dossier.locator('#prev').click()
  assert.equal(await dossier.locator('#art-name').textContent(), 'Ancestral Recall')
  await front.press('ArrowRight')
  assert.equal(await dossier.locator('#num').textContent(), '01')
  await front.press('Enter')
  await lightbox.waitFor()
  for (const number of [232, 83, 174, 39, 186, 47]) {
    const base = 'media/classic/lea-' + number
    assert.equal(await front.locator('img').getAttribute('src'), base + '.webp')
    assert.equal(await dossier.locator('#art-image').getAttribute('src'), base + '-art.webp')
    assert.equal(await dossier.locator('#credit').evaluate(a => a.pathname.split('/')[3]), String(number))
    await dossier.locator('#cards .front img, #art-image').evaluateAll(images => Promise.all(images.map(img => img.decode())))
    await dossier.keyboard.press('ArrowRight')
  }
  assert.match(await dossier.locator('#art-caption').textContent(), /Black Lotus/)
  await dossier.keyboard.press('Escape')
  await lightbox.waitFor({state:'hidden'})
  assert.equal(await front.evaluate(node => node === document.activeElement), true)

  const navToggle = dossier.locator('#menu')
  await navToggle.click()
  assert.equal(await navToggle.getAttribute('aria-expanded'), 'true')
  await dossier.keyboard.press('Escape')
  assert.equal(await navToggle.getAttribute('aria-expanded'), 'false')
  await navToggle.click()
  await dossier.locator('#nav a[href="#printings"]').click()
  await dossier.waitForURL(publicCase + '#printings')
  assert.equal(await navToggle.getAttribute('aria-expanded'), 'false')
  for (const [name, prints] of [['反击咒语', ['lea-54','sta-15']], ['闪电击', ['lea-161','sta-42']]]) {
    const option = dossier.locator('#pair-options').getByRole('button', {name})
    await option.click()
    assert.equal(await option.getAttribute('aria-pressed'), 'true')
    const images = dossier.locator('#printings .pair img')
    await images.first().scrollIntoViewIfNeeded()
    assert.deepEqual(await images.evaluateAll(async nodes => {
      await Promise.all(nodes.map(img => img.decode()))
      return nodes.map(img => img.getAttribute('src'))
    }), prints.map(print => 'media/classic/' + print + '.webp'))
  }
  assert.deepEqual(idleMovies, [])
  await dossier.evaluate(() => sessionStorage.setItem('mtg-vault-return', 'gallery-mtg?image=pair&split=80'))
  await dossier.goto(root)
  await dossier.goto(publicCase + '#lesson')
  await dossier.locator('[data-id=lesson][aria-current]').waitFor()
  assert.equal(await dossier.locator('#return').evaluate(a => a.hash), '#mtg-vault', 'A shared URL starts a fresh visit')
  assert.deepEqual(idleMovies, [])
  assert.equal(await dossier.locator('#poster').evaluate(a => a.href), movieUrl('lesson'))
  assert.deepEqual(await dossier.locator('.films b').allTextContents(), [
    '收藏账本速览', '版本与估值', '补录买价', 'Alpha 经典卡展',
  ])
  assert.deepEqual(await dossier.locator('.films small').allTextContents(), [
    '从卡牌入库到整本估值', '两版闪电击，怎样算进总值', '用收据回算历史盈亏', '从黑莲花到五色代表牌',
  ])
  assert.equal(await dossier.locator('#related').getAttribute('href'), '#demo')
  await dossier.locator('#notes summary').click()
  await dossier.locator('.cue').last().waitFor({state:'attached'})
  assert.equal(await dossier.locator('.cue').count(), 21)
  const row = () => dossier.locator('.numbers dd').allTextContents()
  assert.deepEqual(await row(), ['¥2,400','¥1,800','+¥600','+¥200'])
  await dossier.locator('[data-amount="800"]').click()
  assert.deepEqual(await row(), ['¥2,400','¥1,600','+¥800','+¥400'])
  await dossier.locator('[data-amount="1000"]').click()
  assert.equal(await dossier.locator('#today').textContent(), '+¥600')
  const menu = dossier.locator('#series-menu summary')
  const results = dossier.locator('.series-cards li:visible')
  assert.equal(await results.count(), 3)
  await menu.press('Enter')
  for (const [code, qty] of [['EOE', 3], ['EOC', 2], ['EOS', 1]]) {
    const option = dossier.locator('[data-edition="' + code + '"]')
    await option.press('Space')
    assert.equal(await option.getAttribute('aria-pressed'), 'true')
    assert.equal(await results.count(), 1)
    assert.equal(await results.getAttribute('data-set'), code)
    assert.equal(await dossier.locator('#series-count').textContent(), code + ' · ' + qty + ' 张')
  }
  await menu.click()
  await dossier.locator('#all-editions').click()
  assert.equal(await results.count(), 3)
  assert.equal(await dossier.locator('#series-count').textContent(), '全系列 · 6 张')
  assert.equal(await dossier.locator('#today').textContent(), '+¥600')
  assert(await dossier.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  assert.deepEqual(idleMovies, [])
  await dossier.locator('#calculation summary').click()
  assert.match(await dossier.locator('#today-math').textContent(), /2,400 .*1,800 .*600/)
  await dossier.locator('#batches summary').click()
  await dossier.locator('#batch-apply').click()
  assert.match(await dossier.locator('#batch-cost').textContent(), /1,600$/)
  await dossier.locator('[data-batch="1"]').click()
  await dossier.locator('#batch-apply').click()
  assert.match(await dossier.locator('#batch-today').textContent(), /1,750 = ¥650$/)
  assert.match(await dossier.locator('#batch-past').textContent(), /1,750 = ¥250$/)
  assert.equal(await dossier.locator('#batch-current').textContent(), '两期各减少 ¥150')
  assert.equal(await dossier.locator('#batch-overall').textContent(), '两期各增加 ¥50')
  await dossier.locator('#batch-reset').click()
  assert.equal(await dossier.locator('#batch-current').textContent(), '已还原两笔')
  assert.equal(await dossier.locator('#batch-overall').textContent(), '两期盈亏不变')
  assert.match(await dossier.locator('#batch-cost').textContent(), /1,800$/)
  assert.equal(await dossier.locator('#today').textContent(), '+¥600')
  await dossier.locator('.jump a[href="#engineering"]').click()
  await dossier.waitForURL('**/#engineering')
  for (const [id, expected] of [['conflict','409'], ['recovery','拒绝覆盖'], ['retry','1 条']]) {
    const button = dossier.locator('.scenario-list [aria-controls="' + id + '"]')
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
    assert.equal(await dossier.locator('.records article:visible').count(), 1)
    assert((await dossier.locator('#' + id + ':visible').textContent()).includes(expected))
  }
  await dossier.locator('.method summary').click()
  await dossier.locator('.method img').evaluate(img => img.decode())
  assert.equal(await dossier.locator('.engineering h3').count(), 3)
  assert(await dossier.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  assert.deepEqual(idleMovies, [])
  // Check in-place gallery playback independently of a CI browser's codec support.
  await dossier.route(url => url.pathname.endsWith('.mp4'), route => route.fulfill({ status:200, contentType:'video/mp4', body:'' }))
  await dossier.goto(root + '#gallery-mtg?image=printings&split=61')
  const beforeFilm = dossier.url()
  const switches = dossier.locator('.print-toolbar .exhibition-switch button')
  const swipe = async (from, to) => {
    const a = await from.boundingBox(), b = await to.boundingBox()
    await dossier.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
    await dossier.mouse.down()
    await dossier.mouse.move(b.x + b.width / 2, b.y + b.height / 2, {steps:6})
    await dossier.mouse.up()
  }
  await switches.first().waitFor()
  await switches.first().scrollIntoViewIfNeeded()
  await swipe(switches.first(), switches.last())
  await dossier.locator('.print-surface[data-view=film] .film-retry').waitFor()
  assert.equal(dossier.url(), root + '#gallery-mtg?image=film&split=61')
  assert.equal(await dossier.locator('dialog[open]').count(), 0)
  assert(idleMovies.includes(movieUrl('gallery')))
  await swipe(switches.last(), switches.first())
  // Pointer input can return before Playwright has received the history update.
  await dossier.waitForURL(beforeFilm)
  await dossier.locator('.print-surface[data-view=printings]').waitFor()
  assert.equal(await dossier.locator('.print-pair input').inputValue(), '61')
  await switches.last().click()
  await dossier.locator('.print-cinema video:visible').waitFor()
  await switches.first().click()
  assert.equal(await dossier.locator('.print-cinema video:visible').count(), 0)
  assert.equal(await dossier.locator('.print-pair input').inputValue(), '61')
  await dossier.goto(publicCase)
  const previousRequests = idleMovies.length
  await dossier.goto(root + '#gallery-mtg?image=film&split=61')
  await dossier.locator('.print-cinema video:visible').waitFor()
  assert.equal(idleMovies.length, previousRequests)
  await switches.last().click()
  await dossier.locator('.film-retry:visible').waitFor()
  assert(idleMovies.length > previousRequests, 'The film switch starts playback from a shared poster')
  // Exercise both cuts of the same tour with the local media stub, without a codec dependency.
  await dossier.goto(root + '#mtg-vault')
  for (const [width, cut] of [[390, 'brief-portrait'], [1024, 'brief']]) {
    await dossier.setViewportSize({width, height:844})
    await dossier.locator('.case-feature[data-project=mtg-vault] .case-film-trigger').click()
    await dossier.locator('.vault-error').waitFor()
    assert(idleMovies.includes(movieUrl(cut)))
    assert.deepEqual(await dossier.locator('.vault-chapters button').allTextContents(), [
      '00:00收藏账本', '00:06按版本入库', '00:14按系列筛选',
      '00:23查看总值', '00:32核对成本', '00:41回到卡册',
    ])
    await dossier.locator('.vault-close').click()
    await dossier.locator('.case-film').waitFor({state:'detached'})
  }
  await dossier.close()
  // Hold the controller request to inspect the actual loading layout. No
  // timing assumption about how quickly this browser compiles shaders.
  const studio = await browser.newPage({ viewport:{ width:390, height:844 }, reducedMotion:'reduce' })
  const assets = []
  studio.context().on('request', req => {
    const url = req.url()
    if (/phaseLoaders-|\.(glb|bin|hdr)$/.test(url)) assets.push(url)
  })
  studio.on('pageerror', error => issues.push(error.message))
  studio.on('response', r => { if (r.status() >= 400) issues.push(r.status() + ' ' + r.url()) })
  let resume
  const ready = new Promise(resolve => { resume = resolve })
  await studio.route('**/phaseViewer-*.js', async route => {
    await ready
    await route.continue()
  })
  await studio.goto(root)
  await studio.evaluate(() => document.fonts.ready)
  await studio.locator('.phase-enter').click()
  const surface = studio.locator('.phase-canvas')
  await studio.locator('.phase-canvas[data-state=loading] img').waitFor()
  const initial = await surface.boundingBox()
  assert(await studio.locator('.phase-orbit').isDisabled())
  assert(await studio.locator('.phase-aperture input').isDisabled())
  await studio.keyboard.press('ArrowRight')
  resume()
  await studio.locator('.phase-canvas[data-state=ready] canvas, .phase-canvas[data-state=fallback] img').waitFor()
  const webgl = await surface.getAttribute('data-state') === 'ready'
  if (webgl) {
    assert.deepEqual(await surface.boundingBox(), initial, 'The first 3D frame must not move the viewer')
    assert(await studio.locator('.phase-orbit').isEnabled())
    assert.equal(await studio.locator('.phase-angles button:first-child').getAttribute('aria-pressed'), 'true')
    await studio.locator('.phase-aperture input').fill('75')
    assert.equal(await studio.locator('.phase-aperture output').textContent(), '75%')
  } else {
    // CI runners without WebGL still need the two plates and the retry path.
    assert(!await studio.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2'))))
    await studio.locator('.phase-angles button:last-child').click()
    await studio.locator('.phase-canvas img[src$="-side.webp"]').evaluate(img => img.decode())
    assert(await studio.locator('.phase-retry').isEnabled())
  }
  await studio.keyboard.press('Escape')
  await studio.locator('.phase-enter:focus').waitFor()
  assert.deepEqual(assets, [], 'Iris Loop must not fetch the Phase Form model, lighting or parsers')
  if (webgl) {
    await studio.locator('.phase-caption .phase-choices button:last-child').click()
    await studio.locator('.phase-enter').click()
    await studio.locator('.phase-canvas[data-state=ready] canvas').waitFor()
    assert.equal(assets.filter(url => url.includes('phaseLoaders-')).length, 1)
    assert.equal(assets.filter(url => /\.(bin|glb)$/.test(url)).length, 1)
    assert.equal(assets.filter(url => url.endsWith('.hdr')).length, 1)
    await studio.keyboard.press('Escape')
    await studio.locator('.phase-enter:focus').waitFor()
  }
  await studio.close()
  // The selected model and light must not wait behind the camera download.
  // Keep the controller pending and verify the order without a timing limit.
  const cold = await browser.newPage({ viewport:{ width:768, height:1024 }, reducedMotion:'reduce' })
  cold.on('pageerror', error => issues.push(error.message))
  // Model the network stopping after the interactive portion. Neither
  // the viewer nor its controls may have to wait for the last bytes.
  await cold.addInitScript(() => {
    const request = window.fetch
    const post = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (message, ...args) {
      if (message.frame?.geometry) {
        this.addEventListener('message', event => {
          if (event.data.type === 'painted') window.usedPhaseWorker = true
        }, { once:true })
      }
      if (message.frame?.precision) {
        this.addEventListener('message', event => {
          if (event.data.type === 'painted') window.refined = true
        }, { once:true })
      }
      return post.call(this, message, ...args)
    }
    window.fetch = async (...args) => {
      const response = await request(...args)
      if (!/phase-form-.*\.bin$/.test(response.url)) return response
      const bytes = new Uint8Array(await response.arrayBuffer())
      return new Response(new ReadableStream({
        start(controller) {
          controller.enqueue(bytes.slice(0, 340_000))
          window.finishPhase = () => {
            controller.enqueue(bytes.slice(340_000))
            controller.close()
          }
        },
      }))
    }
  })
  let releaseCamera
  const cameraReady = new Promise(resolve => { releaseCamera = resolve })
  await cold.route('**/phaseViewer-*.js', async route => {
    await cameraReady
    await route.continue()
  })
  await cold.goto(root + '#phase-form')
  try {
    await Promise.all([
      cold.waitForRequest('**/phaseViewer-*.js'),
      cold.waitForRequest(/\/(?:phase-form-[\w-]+\.bin|vesper-form\.glb)$/),
      cold.waitForRequest('**/phase-ion-studio.hdr'),
      cold.locator('.phase-enter').click(),
    ])
    await cold.locator('.phase-canvas[data-state=loading] img').waitFor()
  } finally {
    releaseCamera()
  }
  await cold.locator('.phase-canvas[data-state=ready] canvas, .phase-canvas[data-state=fallback] img').waitFor()
  if (webgl) {
    const canvas = await cold.locator('.phase-canvas[data-state=ready] canvas').elementHandle()
    await cold.locator('.phase-angles button:last-child').click()
    assert.equal(await cold.locator('.phase-angles button:last-child').getAttribute('aria-pressed'), 'true')
    await cold.evaluate(() => window.finishPhase())
    if (await cold.evaluate(() => window.usedPhaseWorker)) await cold.waitForFunction(() => window.refined)
    assert(await canvas.evaluate(node => node.isConnected))
    assert.equal(await cold.locator('.phase-angles button:last-child').getAttribute('aria-pressed'), 'true')
  }
  await cold.close()
  // A cold gallery worker can arrive while its canvas is behind the studio.
  // No gradients should start there until the visitor returns to the page.
  const direct = await browser.newPage({ viewport:{ width:1440, height:900 }, reducedMotion:'no-preference' })
  direct.on('pageerror', error => issues.push(error.message))
  const files = []
  direct.on('request', req => files.push(new URL(req.url()).pathname))
  await direct.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { configurable:true, value:{ effectiveType:'4g' } })
    window.drawsBehindDialog = 0
    const post = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (data, ...args) {
      if (data === 'connect') {
        window.allowPainter = () => post.call(this, data, ...args)
        return
      }
      if ((data?.prepare || data?.w) && document.querySelector('.phase-dialog[open]')) window.drawsBehindDialog++
      return post.call(this, data, ...args)
    }
  })
  await direct.goto(root + '#phase-form', { waitUntil:'domcontentloaded' })
  await direct.locator('.phase-enter').click()
  await direct.locator('.phase-dialog[open]').waitFor()
  await direct.evaluate(() => window.allowPainter())
  await direct.waitForFunction(() => !window.zyFlowPreview?.connected)
  await direct.locator('.phase-canvas[data-state=ready],.phase-canvas[data-state=fallback]').waitFor()
  assert.equal(await direct.evaluate(() => window.drawsBehindDialog), 0)
  assert.equal(files.filter(f => f.includes('phaseWorker-')).length, 1)
  assert(files.some(f => f.includes('phaseWorker-direct-')))
  assert.equal(files.filter(f => f.includes('phaseViewer-')).length, 1)
  assert.equal(files.filter(f => f.endsWith('.hdr')).length, 1)
  assert.equal(files.filter(f => f.endsWith('.bin')).length, 1)
  await direct.keyboard.press('Escape')
  await direct.locator('.flux-field[data-painted=true]').waitFor()
  await direct.close()
  // A delayed first flow frame must never look like a failed PNG export.
  const flow = await browser.newPage({ viewport:{ width:390, height:844 }, reducedMotion:'reduce' })
  let startFlow
  const flowReady = new Promise(resolve => { startFlow = resolve })
  await flow.route('**/fluxWorker-*.js', async route => {
    await flowReady
    await route.continue()
  })
  await flow.goto(root + '#gallery-flow', { waitUntil:'domcontentloaded' })
  await flow.locator('.flow-wait').waitFor()
  assert(await flow.locator('.vg-live-actions .flow-save').isDisabled())
  startFlow()
  await flow.locator('.vg-live-actions .flow-save:enabled').waitFor()
  assert.equal(await flow.locator('.flow-wait,.flow-error').count(), 0)
  await flow.close()
  // The homepage primes the real gallery worker. It must not mount a second
  // worker or display the small preparation buffer as visible artwork.
  const home = await browser.newPage({ viewport:{ width:1440, height:900 }, reducedMotion:'no-preference' })
  const painters = []
  home.on('worker', worker => {
    if (worker.url().startsWith('data:text/javascript') || worker.url().includes('fluxWorker-')) painters.push(worker)
  })
  home.on('pageerror', error => issues.push(error.message))
  await home.goto(root)
  const field = home.locator('.flux-field[data-painted=true]')
  await field.waitFor()
  assert(await field.evaluate(canvas => canvas.width > 480 && canvas.height > 240))
  assert.equal(painters.length, 1, 'Use one Vector Bloom painter on the homepage')
  // Reversing a narrow-screen transition must cancel its previous snapshot.
  await home.setViewportSize({ width:390, height:844 })
  await home.locator('#gallery').evaluate(section => section.scrollIntoView({ behavior:'instant' }))
  const clipping = await home.evaluate(async () => {
    document.querySelector('#gallery .showcase-next').click()
    await new Promise(resolve => requestAnimationFrame(resolve))
    const animations = document.querySelector('#gallery .showcase-slide').getAnimations()
    const reveal = animations.some(a => a.effect.getKeyframes().some(frame => frame.clipPath))
    document.querySelector('#gallery .showcase-prev').click()
    return reveal
  })
  assert(clipping, 'The mobile gallery should use a directional reveal')
  await home.locator('#gallery [data-active="flow"] .flux-field[data-painted]').waitFor()
  await home.waitForFunction(() => !document.querySelector('#gallery .showcase-ghost').firstChild)
  await home.close()
  // If inline workers are restricted, the ordinary file must still work.
  const restricted = await browser.newPage({ viewport:{ width:1440, height:900 }, reducedMotion:'no-preference' })
  restricted.on('pageerror', error => issues.push(error.message))
  await restricted.addInitScript(() => {
    window.Worker = class extends Worker {
      constructor(url, options) {
        if (String(url).startsWith('data:')) throw new DOMException('Blocked', 'SecurityError')
        super(url, options)
      }
    }
  })
  await restricted.goto(root)
  await restricted.locator('.flux-field[data-painted=true]').waitFor()
  assert(restricted.workers().some(worker => worker.url().includes('fluxWorker-')))
  await restricted.close()
  // With the full stylesheet stalled, the hero should already be styled
  // and usable. The visitor's selection must survive the hand-off to React.
  const intro = await browser.newPage({ viewport:{ width:390, height:844 }, reducedMotion:'reduce' })
  intro.on('pageerror', error => issues.push(error.message))
  let releaseStyles
  const styles = new Promise(resolve => { releaseStyles = resolve })
  await intro.route('**/index-*.css', async route => {
    await styles
    await route.continue()
  })
  await intro.goto(root, { waitUntil:'commit' })
  try {
    await intro.locator('.static-visual img').evaluate(img => img.decode())
    assert.equal(await intro.locator('.site-header').count(), 0)
    await intro.locator('.static-actions a[href="#gallery"]').click()
  } finally {
    releaseStyles()
  }
  await intro.locator('#main-navigation [href="#gallery"][aria-current]').waitFor()
  assert.equal(await intro.locator('.static-folio').count(), 0)
  await intro.close()
  const fallback = await browser.newPage({javaScriptEnabled:false})
  await fallback.goto(root)
  await fallback.locator('.static-folio a[href$=".pdf"]').waitFor({ timeout:5000 })
  assert.deepEqual(await movieLinks(fallback.locator('.static-folio a')), [movieUrl('brief')])
  await fallback.goto(root + 'projects/mtg-vault/')
  assert.equal(await fallback.locator('.records article:visible').count(), 3)
  assert.equal(await fallback.locator('.scenario-list:visible').count(), 0)
  assert.deepEqual(await movieLinks(fallback.locator('.films a')), ['brief','story','lesson','gallery'].map(movieUrl))
  await fallback.close()
  assert.deepEqual(issues, [])
} finally {
  await browser?.close()
  await server.close()
}
