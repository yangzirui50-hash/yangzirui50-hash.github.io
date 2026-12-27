import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, Download, Github } from 'lucide-react'
import { portfolioFile, profile } from '../data/portfolio'
import { currentAnchorId } from '../lib/anchor'
import { palettes, usePalette } from '../hooks/usePalette'
import BrandGlyph from '../components/BrandGlyph'
import QuickIndex from '../components/QuickIndex'

const navigation = [
  { href: '#gallery', label: 'Gallery', short: '画廊' },
  { href: '#projects', label: 'Projects', short: '项目' },
  { href: '#about', label: 'About', short: '关于' },
  { href: '#capabilities', label: 'Capabilities', short: '能力' },
  { href: '#contact', label: 'Contact', short: '联系' },
]

export default function SiteHeader() {
  const { palette, setPalette } = usePalette()
  const [activeSection, setActiveSection] = useState('')
  const chosen = useRef('')
  const scrollInputUntil = useRef(0)

  const selectSection = useCallback((id: string) => {
    chosen.current = id
    scrollInputUntil.current = 0
    setActiveSection(id)
  }, [])

  useEffect(() => {
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!icon) return
    const url = new URL(icon.href)
    url.hash = palette === 'solar' ? '#solar' : ''
    if (icon.href !== url.href) icon.href = url.href
  }, [palette])

  useLayoutEffect(() => {
    const sections = navigation
      .map((item) => document.getElementById(item.href.slice(1)))
      .filter((section): section is HTMLElement => Boolean(section))
    let frame = 0
    let lastScroll = window.scrollY

    const updateActiveSection = () => {
      const marker = Math.max(110, window.innerHeight * 0.3)
      let current = ''
      let nearest = -Infinity
      let chosenInView = false
      for (const section of sections) {
        const { top, bottom } = section.getBoundingClientRect()
        if (section.id === chosen.current) chosenInView = Math.min(bottom, window.innerHeight) > Math.max(top, 110)
        // Side-by-side chapters share a start line. An explicit anchor selects either one.
        if (top <= marker && top > nearest + 1) {
          nearest = top
          current = section.id
        }
      }
      const atPageBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8
      if (atPageBottom) current = 'contact'
      // Only actual movement should override the anchor. On taller screens
      // the final chapter can share the viewport with About and Capabilities.
      const moved = Math.abs(window.scrollY - lastScroll) > 0.5
      const crossedFooter = atPageBottom ? window.scrollY > lastScroll : chosen.current === 'contact'
      if (moved && performance.now() < scrollInputUntil.current && (!chosenInView || crossedFooter)) chosen.current = ''
      lastScroll = window.scrollY
      setActiveSection(chosen.current || current)
      frame = 0
    }

    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateActiveSection)
    }

    const syncAnchor = () => {
      const target = document.getElementById(currentAnchorId())
      // A known destination never needs to wait for a scroll measurement.
      selectSection(target?.closest('section[id]')?.id ?? '')
      if (!chosen.current) scheduleUpdate()
    }
    const registerScrollInput = () => {
      scrollInputUntil.current = performance.now() + 450
    }
    // Tab can cross a chapter without scrolling at all, especially between the
    // two profile columns. Keep the shareable fragment and history untouched.
    const onFocus = (event: FocusEvent) => {
      const target = event.target
      if (!(target instanceof HTMLElement) || !target.matches(':focus-visible') || target.closest('dialog')) return
      const chapter = target.closest('main section[id]')
      if (chapter) selectSection(chapter.id)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || (event.target as Element)?.closest('input,textarea,select,[contenteditable],canvas,dialog')) return
      if (event.key === ' ' && (event.target as Element)?.closest('button,summary')) return
      if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key)) registerScrollInput()
    }
    syncAnchor()
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate)
    window.addEventListener('popstate', syncAnchor)
    window.addEventListener('hashchange', syncAnchor)
    window.addEventListener('showcasechange', syncAnchor)
    window.addEventListener('pageshow', syncAnchor)
    window.addEventListener('wheel', registerScrollInput, { passive: true })
    window.addEventListener('touchmove', registerScrollInput, { passive: true })
    document.addEventListener('focusin', onFocus)
    window.addEventListener('keydown', onKey)
    document.documentElement.addEventListener('pointerdown', onScrollbar)
    function onScrollbar(event: PointerEvent) {
      if (event.clientX >= document.documentElement.clientWidth) registerScrollInput()
    }
    return () => {
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
      window.removeEventListener('popstate', syncAnchor)
      window.removeEventListener('hashchange', syncAnchor)
      window.removeEventListener('showcasechange', syncAnchor)
      window.removeEventListener('pageshow', syncAnchor)
      window.removeEventListener('wheel', registerScrollInput)
      window.removeEventListener('touchmove', registerScrollInput)
      document.removeEventListener('focusin', onFocus)
      window.removeEventListener('keydown', onKey)
      document.documentElement.removeEventListener('pointerdown', onScrollbar)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [selectSection])

  return (
    <header className="site-header" data-scrolled={!!activeSection}>
      <a className="wordmark" href="#top" aria-label="ZY Parallax · 返回首屏"><BrandGlyph /><span className="brand-name">Parallax</span></a>
      <nav id="main-navigation" aria-label="主导航">
        <ul className="navigation-list">
          {navigation.map((item) => {
            const isActive = activeSection === item.href.slice(1)
            return (
              <li key={item.href}>
                <a
                  href={item.href}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={event => {
                    if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) selectSection(item.href.slice(1))
                  }}
                >
                  <span className="nav-en">{item.label}</span><span className="nav-zh">{item.short}</span>
                </a>
              </li>
            )
          })}
        </ul>
      </nav>
      <div className="header-tools">
        <fieldset className="header-palette">
          <legend className="sr-only">网站配色主题</legend>
          {palettes.map(tone => (
            <label key={tone.id} data-tone={tone.id} title={tone.name}>
              <input type="radio" name="site-palette" value={tone.id} checked={palette === tone.id} onChange={() => setPalette(tone.id)} />
              <span className="header-swatch" aria-hidden="true" /><span className="tone-name">{tone.name}</span>
            </label>
          ))}
        </fieldset>
        <QuickIndex onNavigate={selectSection} />
        <a className="header-github" href={profile.github} target="_blank" aria-label="打开 GitHub 主页" rel="noreferrer">
          <Github size={18} strokeWidth={1.8} aria-hidden="true" /><span>GitHub</span><ArrowUpRight size={14} aria-hidden="true" />
        </a>
        <a className="header-pdf" {...portfolioFile} title="下载单页作品集 PDF">
          <span className="sr-only">下载作品集</span><span className="pdf-long">单页</span>PDF<Download size={15} aria-hidden="true" />
        </a>
      </div>
    </header>
  )
}
