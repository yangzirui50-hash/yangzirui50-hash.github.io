;(() => {
  'use strict'
  const $ = (id) => document.getElementById(id)

  // A single canonical URL serves both portfolio sections. Preserve the source
  // within the active tab, without appending navigation state to shared links.
  function setupReturn() {
    const key = 'mtg-vault-return'
    let from = history.state?.mtgReturn
    try {
      const pending = sessionStorage.getItem(key)
      const previous = document.referrer && new URL(document.referrer)
      const home = new URL('../../', location.href)
      const viaHome = previous && previous.origin === home.origin && previous.pathname === home.pathname
      // A reload can start before the native anchor's hashchange handler saves
      // this history entry. Only reuse the tab's copy on entry or reload.
      const navigation = performance.getEntriesByType('navigation')[0]?.type
      if (!from && (navigation === 'reload' || (navigation === 'navigate' && viaHome))) from = pending
      sessionStorage.removeItem(key)
    } catch {
      /* A direct visit can always return to Selected Projects. */
    }
    if (
      typeof from !== 'string' ||
      !/^gallery-mtg\?image=(?:printings|film|pair|overview|pnl)&split=(?:100|[1-9]?\d)$/.test(from)
    )
      return
    try {
      sessionStorage.setItem(key, from)
    } catch {
      /* History can still restore this visit. */
    }
    $('return').href = '../../#' + from
    $('origin-label').textContent = '视觉画廊'
    function keepOrigin() {
      if (history.state?.mtgReturn !== from) history.replaceState({ ...history.state, mtgReturn: from }, '')
    }
    keepOrigin()
    window.addEventListener('hashchange', keepOrigin)
  }
  setupReturn()

  // The centre and its two neighbours are actual printings. Swap DOM roles so
  // changing the featured card never interrupts film playback or the demos.
  const editions93 = [
    [232, 'Black Lotus', '黑莲花', 'Christopher Rush'],
    [83, 'Time Walk', '时间行走', 'Amy Weber'],
    [174, 'Shivan Dragon', '西瓦巨龙', 'Melissa A. Benson'],
    [39, 'Serra Angel', '撒拉天使', 'Douglas Shuler'],
    [186, 'Birds of Paradise', '天堂鸟', 'Mark Poole'],
    [47, 'Ancestral Recall', '先人的召还', 'Mark Poole'],
  ]
  const art = $('art-dialog')
  const stage = $('cards')
  const hero = document.querySelector('.hero')
  const deck = [...stage.children]
  const length = editions93.length
  let focus = 0
  const wrap = (n) => (n + length) % length
  const slug = (title) => title.toLowerCase().replaceAll(' ', '-')
  const path = (id) => 'media/classic/lea-' + id
  const caption = () => {
    const [id, title, zh, artist] = editions93[focus]
    $('art-image').src = path(id) + '-art.webp'
    $('art-image').alt = zh + ' · ' + artist
    $('art-caption').textContent = zh + '  /  ' + title
    $('credit').href = 'https://scryfall.com/card/lea/' + id + '/' + slug(title)
    $('credit').textContent = artist + '   ·   LEA #' + id + ' ↗'
  }
  function inspect() {
    caption()
    if (!art.open) art.showModal()
  }
  function feature(step) {
    const active = document.activeElement
    if (step === 1) deck.push(deck.shift())
    if (step === -1) deck.unshift(deck.pop())
    focus = wrap(focus + step)
    const [id, title, zh] = editions93[focus]
    deck.forEach((element, index) => {
      const [number, name, label] = editions93[wrap(focus + index - 1)]
      const src = path(number) + '.webp'
      const img = element.firstElementChild
      const recycled = img.getAttribute('src') !== src
      if (recycled) img.src = src
      img.alt = name
      element.setAttribute('aria-label', index === 1 ? '查看' + label + '插画' : '切换到' + label)
      element.className = 'card ' + ['left', 'front', 'right'][index]
      element.tabIndex = index === 1 ? 0 : -1
      // Send the incoming card out from behind the centre. A replacement
      // must not flash across the old card's path on a fast double click.
      if (step && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        element
          .getAnimations()
          .filter((a) => a.id === 'deal')
          .forEach((a) => a.cancel())
        if (recycled) {
          element.getAnimations().forEach((a) => a.cancel())
          element.animate(
            [{ transform: 'translateY(3%) scale(.86)', opacity: 0 }, { opacity: 1, offset: 0.45 }, {}],
            { id: 'deal', duration: 560, easing: 'cubic-bezier(.21,.72,.25,1)' },
          )
        }
      }
    })
    if (deck.includes(active)) deck[1].focus({ preventScroll: true })
    hero.dataset.print = id
    $('num').textContent = String(focus + 1).padStart(2, '0')
    hero.style.setProperty('--pos', focus)
    $('art-name').textContent = title
    $('open-art').setAttribute('aria-label', '放大查看' + zh + '插画')
    if (art.open) caption()
  }
  $('open-art').hidden = false
  document.querySelector('.hero .stepper').hidden = false
  $('open-art').onclick = inspect
  $('close-art').onclick = () => art.close()
  art.addEventListener('close', () => {
    if (deck.includes(document.activeElement)) deck[1].focus({ preventScroll: true })
  })
  art.addEventListener('click', (e) => {
    if (e.target === art) art.close()
  })
  for (const key of ['prev', 'next', 'art-prev', 'art-next'])
    $(key).onclick = () => feature(key.endsWith('next') ? 1 : -1)
  for (const face of deck)
    face.onclick = () => {
      const dir = deck.indexOf(face) - 1
      if (dir) feature(dir)
      else inspect()
    }
  function navigate(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    feature(e.key === 'ArrowRight' ? 1 : -1)
  }
  hero.addEventListener('keydown', navigate)
  art.addEventListener('keydown', navigate)
  let point
  stage.addEventListener('pointerdown', (e) => {
    if (e.isPrimary) point = [e.clientX, e.clientY]
  })
  stage.addEventListener('pointercancel', () => {
    point = null
  })
  stage.addEventListener('pointerup', (e) => {
    if (!point || !e.isPrimary) return
    const dx = e.clientX - point[0],
      dy = e.clientY - point[1]
    point = null
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      const block = (ev) => {
        ev.preventDefault()
        ev.stopImmediatePropagation()
      }
      stage.addEventListener('click', block, { once: true, capture: true })
      setTimeout(() => stage.removeEventListener('click', block, true), 350)
      feature(dx < 0 ? 1 : -1)
    }
  })
  feature(0)

  const nav = $('nav'),
    menu = $('menu'),
    bar = $('mast')
  const toc = [...nav.children]
  const sections = toc.map((a) => document.querySelector(a.hash))
  function closeNav() {
    menu.setAttribute('aria-expanded', 'false')
    bar.classList.remove('expanded')
  }
  menu.hidden = false
  menu.addEventListener('click', (event) => {
    const expanded = bar.classList.toggle('expanded')
    menu.setAttribute('aria-expanded', String(expanded))
    if (expanded && !event.detail) toc[0].focus()
  })
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target)) closeNav()
  })
  bar.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeNav()
      menu.focus()
    }
  })
  bar.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !bar.contains(e.relatedTarget)) closeNav()
  })
  let frame = 0,
    previous = -1
  function highlight() {
    frame = 0
    bar.classList.toggle('solid', scrollY > 22)
    const i = sections.findLastIndex((section) => section.getBoundingClientRect().top <= innerHeight * 0.35)
    if (i === previous) return
    previous = i
    toc.forEach((a, n) => {
      if (n === i) a.setAttribute('aria-current', 'location')
      else a.removeAttribute('aria-current')
    })
  }
  const update = () => {
    if (!frame) frame = requestAnimationFrame(highlight)
  }
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update)
  highlight()

  const pairs = [
    ['闪电击', 'lightning-bolt', [161, 'Christopher Rush'], [42, 'Anato Finnstark']],
    ['反击咒语', 'counterspell', [54, 'Mark Poole'], [15, 'Olena Richards']],
  ]
  const pairsUI = $('pair-options')
  const plates = [...document.querySelectorAll('.pair figure')]
  const pairBtns = [...pairsUI.children]
  pairBtns.forEach((b, i) =>
    b.addEventListener('click', () => {
      const [label, name, alpha, sta] = pairs[i]
      pairBtns.forEach((btn) => btn.setAttribute('aria-pressed', String(b === btn)))
      plates.forEach((fig, n) => {
        const [id, artist] = n ? sta : alpha
        const set = n ? 'sta' : 'lea'
        fig.querySelector('a').href = 'https://scryfall.com/card/' + set + '/' + id + '/' + name
        const img = fig.querySelector('img')
        img.src = 'media/classic/' + set + '-' + id + '.webp'
        img.alt = label + ' · ' + fig.querySelector('b').textContent
        fig.querySelector('span').textContent = artist
      })
    }),
  )
  pairsUI.hidden = false

  // The three records are dated, synthetic examples. Nothing is written or run.
  const scenarios = document.querySelector('.scenario-list')
  const buttons = [...scenarios.querySelectorAll('button')]
  function showRecord(active) {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button === active))
      $(button.getAttribute('aria-controls')).hidden = button !== active
    }
  }
  buttons.forEach((button) => button.addEventListener('click', () => showRecord(button)))
  showRecord(buttons[0])
  scenarios.hidden = false

  // This sample is independent of the receipt above. A family includes all three codes.
  const editions = [...$('editions').querySelectorAll('button')]
  const cards = document.querySelectorAll('.series-cards li')
  function filterEdition(active) {
    const code = active?.dataset.edition
    for (const button of editions) button.setAttribute('aria-pressed', String(button === active))
    let count = 0
    for (const card of cards) {
      card.hidden = Boolean(code && card.dataset.set !== code)
      if (!card.hidden) count += Number(card.dataset.qty)
    }
    $('series-count').textContent = (code || '全系列') + ' · ' + count + ' 张'
    $('all-editions').hidden = !code
  }
  for (const button of editions) button.addEventListener('click', () => filterEdition(button))
  $('all-editions').addEventListener('click', () => {
    $('series-menu').querySelector('summary').focus({ preventScroll: true })
    filterEdition(null)
  })
  $('editions').hidden = false

  const catalog = {
    brief: {
      title: '一张牌，两种价格',
      detail: '中文字幕',
      duration: '00:45',
      note: '同一张牌，普通版和闪卡分别查价。补查 100 天的行情，缺了 4 天报价，曲线上就留下 4 天空白。',
      chapters: [
        [0, '两种价格'],
        [10, '核对入库'],
        [20, '补查行情'],
        [35, '收藏总值'],
      ],
    },
    story: {
      title: '每一笔，都有来处',
      detail: '产品片 · 中文字幕',
      duration: '01:15',
      note: '一盒 60 张牌值多少钱？跟一张卡查报价、补收据，再算出扣掉手续费后能拿到多少。金额是示例。',
      chapters: [
        [0, '整盒估值'],
        [10, '确认规格'],
        [24, '补查历史'],
        [39, '补一张收据'],
        [56, '卖出试算'],
      ],
    },
    lesson: {
      title: '补录买价，回算盈亏',
      detail: '普通话 · 中文字幕',
      duration: '01:40',
      note: '在 v1.2 合成账本里找到原批次，补录 800 元收据。跳到 00:48 看操作，01:09 核对两组结果。普通话配音。',
      chapters: [
        [0, '启动演示'],
        [15, '核对估值'],
        [32, '找到卡牌'],
        [48, '补录买价'],
        [69, '复核盈亏'],
      ],
    },
    gallery: {
      title: '藏于光中',
      detail: '音乐 · 中文字幕',
      duration: '00:48',
      note: '从三张地牌的光影展柜走进数字卡册。观察印次编号、系列筛选和五幅黑白插画是怎样对应的。',
      chapters: [
        [0, '三张地牌'],
        [19, '系列筛选'],
        [24, '墨色侧影'],
        [34, '五幅连作'],
        [39, '双色界面'],
      ],
    },
  }
  const links = [...document.querySelectorAll('.films a')]
  const originalTitle = document.title
  const device = matchMedia('(max-width: 680px) and (orientation: portrait)')
  let selected = ''
  let portrait = device.matches
  let media = null
  let captions = []
  let cueIndex = -1
  let requested = 0
  let shareTimer = 0
  const stamp = (s) =>
    [Math.floor(s / 60), Math.floor(s % 60)].map((i) => String(i).padStart(2, '0')).join(':')
  const parse = (t) => t.split(':').reduce((value, n) => value * 60 + Number(n), 0)
  const movie = () => (selected === 'brief' && portrait ? 'brief-portrait' : selected)

  function cueButton(time, label, className) {
    const b = document.createElement('button')
    const mark = document.createElement(className === 'cue' ? 'time' : 'span')
    b.type = 'button'
    b.className = className
    mark.textContent = stamp(time)
    b.append(mark, document.createTextNode(label))
    b.addEventListener('click', () => play(time, true))
    return b
  }
  async function transcript() {
    const id = selected
    const version = ++requested
    const area = $('transcript')
    area.replaceChildren()
    captions = []
    cueIndex = -1
    if (!$('notes').open) return
    try {
      const result = await fetch('media/' + id + '.zh.vtt')
      if (!result.ok) throw Error('Missing transcript')
      const vtt = await result.text()
      if (version !== requested || id !== selected) return
      for (const raw of vtt
        .trim()
        .split(/\r?\n\r?\n/)
        .slice(1)) {
        const [time, ...lines] = raw.split(/\r?\n/)
        const [start, end] = time.split(' --> ').map(parse)
        if (!Number.isFinite(start + end)) continue
        const button = cueButton(start, lines.join(' '), 'cue')
        captions.push({ start, end, button })
        area.append(button)
      }
      if (!captions.length) throw Error('Empty transcript')
      markCue()
    } catch {
      if (version !== requested) return
      const alt = document.createElement('a')
      alt.href = 'media/' + id + '.zh.vtt'
      alt.textContent = '打开中文字幕文件'
      area.replaceChildren(alt)
    }
  }
  function markCue() {
    const time = media?.currentTime ?? -1
    const index = captions.findIndex((c) => time >= c.start && time < c.end)
    if (index === cueIndex) return
    captions[cueIndex]?.button.removeAttribute('aria-current')
    captions[index]?.button.setAttribute('aria-current', 'true')
    cueIndex = index
  }
  function labelFormat() {
    $('format').hidden = selected !== 'brief'
    $('format').textContent = portrait ? '换横版' : '换竖版'
    $('poster').href = $('fallback').href = 'media/' + movie() + '.mp4'
  }
  function stop() {
    const old = media
    media = null
    if (old) {
      old.pause()
      old.removeAttribute('src')
      old.load()
    }
    $('screen').replaceChildren()
    $('stage').classList.remove('tall')
    $('error').hidden = true
    $('poster').hidden = false
  }
  function choose(id) {
    if (!Object.hasOwn(catalog, id) || id === selected) return
    stop()
    selected = id
    const info = catalog[id]
    document.title = id === 'brief' ? originalTitle : info.title + ' · MTG Vault · 杨梓睿'
    for (const link of links) {
      if (id === link.dataset.id) link.setAttribute('aria-current', 'true')
      else link.removeAttribute('aria-current')
    }
    $('cover').src = id === 'brief' ? 'media/classic/ema-49-art.webp' : 'media/' + id + '.webp'
    $('cover').alt =
      id === 'brief' ? 'Force of Will · Terese Nielsen，项目速览封面' : info.title + ' · 影片封面'
    $('poster').setAttribute('aria-label', '播放' + info.title + '，时长 ' + info.duration)
    const tail = document.createElement('span')
    tail.textContent = '· ' + info.detail
    $('track').replaceChildren(document.createTextNode(info.title), tail)
    $('synopsis').textContent = info.note
    $('chapters').replaceChildren(...info.chapters.map(([time, label]) => cueButton(time, label, 'chapter')))
    labelFormat()
    transcript()
  }
  function reveal() {
    const box = $('stage').getBoundingClientRect()
    if (box.top < bar.offsetHeight || box.bottom > innerHeight - 10)
      $('stage').scrollIntoView({ block: 'center', behavior: 'instant' })
  }
  function play(at = 0, bringIntoView = false) {
    if (!media || media.error) {
      if (media) stop()
      const key = movie()
      const player = document.createElement('video')
      player.playsInline = true
      player.controls = true
      player.preload = 'none'
      player.setAttribute('aria-label', catalog[selected].title + ' · ' + catalog[selected].detail)
      player.poster = 'media/' + key + '.webp'
      player.src = 'media/' + key + '.mp4'
      for (const [lang, label] of [
        ['zh', '简体中文'],
        ['en', 'English'],
      ]) {
        const track = document.createElement('track')
        Object.assign(track, {
          kind: 'subtitles',
          src: 'media/' + selected + '.' + lang + '.vtt',
          srclang: lang,
          label,
        })
        player.append(track)
      }
      player.addEventListener('timeupdate', markCue)
      player.addEventListener('error', () => {
        if (media === player) $('error').hidden = false
      })
      media = player
      $('screen').replaceChildren(player)
      $('poster').hidden = true
      $('stage').classList.toggle('tall', key === 'brief-portrait')
    }
    const ref = media
    if (at !== null) ref.currentTime = at
    else if (ref.ended) ref.currentTime = 0
    ref.play().catch(() => {
      if (ref === media && ref.error) $('error').hidden = false
    })
    if (bringIntoView || movie() === 'brief-portrait') reveal()
  }
  function openHash() {
    const key = location.hash.slice(1)
    if (!key) {
      media?.pause()
      choose('brief')
    } else if (!Object.hasOwn(catalog, key)) media?.pause()
    else {
      choose(key)
      $('cinema').scrollIntoView({ behavior: 'instant', block: 'start' })
    }
  }
  $('watch').addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    if (location.hash !== '#brief') history.pushState(history.state, '', '#brief')
    choose('brief')
    play(0, true)
    media.focus({ preventScroll: true })
  })
  $('poster').addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    play(0, true)
    if (e.detail === 0) media.focus({ preventScroll: true })
  })
  for (const link of links) {
    link.href = '#' + link.dataset.id
    link.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      const id = link.dataset.id
      if (location.hash !== '#' + id) history.pushState(history.state, '', '#' + id)
      choose(id)
      play(null, true)
    })
  }
  $('format').addEventListener('click', () => {
    const at = media?.currentTime ?? 0
    const paused = media?.paused ?? false
    const muted = media?.muted ?? false
    portrait = !portrait
    stop()
    labelFormat()
    play(at, true)
    media.muted = muted
    if (paused) media.pause()
  })
  $('share').hidden = false
  $('share').textContent = '复制直达链接'
  $('share').addEventListener('click', async () => {
    const link = new URL(location.href)
    link.hash = selected
    try {
      if (!navigator.clipboard) throw Error('clipboard unavailable')
      await navigator.clipboard.writeText(link.href)
      $('share').textContent = '已复制'
      window.clearTimeout(shareTimer)
      shareTimer = window.setTimeout(() => {
        $('share').textContent = '复制直达链接'
      }, 1800)
    } catch {
      window.prompt('复制这条影片链接', link.href)
    }
  })
  $('show-lesson').addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    if (location.hash !== '#lesson') history.pushState(history.state, '', '#lesson')
    choose('lesson')
    play(48, true)
    media.focus({ preventScroll: true })
  })
  $('notes').hidden = false
  $('notes').addEventListener('toggle', transcript)
  window.addEventListener('hashchange', openHash)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) media?.pause()
  })
  window.addEventListener('pagehide', () => media?.pause())
  const hash = location.hash.slice(1)
  choose(Object.hasOwn(catalog, hash) ? hash : 'brief')
  if (Object.hasOwn(catalog, hash)) requestAnimationFrame(openHash)

  // Only two states from the synthetic receipt fixture. Never request the live ledger.
  const cash = (n) => '¥' + n.toLocaleString('en-US')
  const choices = [...$('control').querySelectorAll('button')]
  for (const button of choices) {
    button.addEventListener('click', () => {
      const amount = Number(button.dataset.amount)
      const total = 800 + amount
      for (const b of choices) b.setAttribute('aria-pressed', String(b === button))
      document.querySelector('.receipt').classList.toggle('applied', amount === 800)
      $('basis').textContent = amount === 800 ? '实付成本' : '参考成本'
      $('cost').textContent = cash(amount)
      $('combined').textContent = cash(total)
      $('today').textContent = '+' + cash(2400 - total)
      $('past').textContent = '+' + cash(2000 - total)
      $('explanation').textContent =
        amount === 800
          ? '成本少了 200 元。总估值仍是 2,400 元，今天的参考盈亏变为 800 元，历史那天变为 400 元。'
          : '今天估值 2,400 元，历史那天估值 2,000 元。分别扣除 1,800 元，得到 600 元和 200 元。'
    })
  }
  $('control').hidden = false
})()
