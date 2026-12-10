import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { profile } from '../data/portfolio'
import { currentAnchorId } from '../lib/anchor'
import { palettes, usePalette } from '../hooks/usePalette'
import BrandGlyph from '../components/BrandGlyph'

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

  useEffect(() => {
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!icon) return
    const url = new URL(icon.href)
    url.hash = palette === 'solar' ? '#solar' : ''
    if (icon.href !== url.href) icon.href = url.href
  }, [palette])

  useEffect(() => {
    const sections = navigation
      .map((item) => document.getElementById(item.href.slice(1)))
      .filter((section): section is HTMLElement => Boolean(section))
    let frame = 0
    let lastScroll = window.scrollY
    let scrollInputUntil = 0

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
      // Reaching a scroll boundary can still emit input events. Only movement out
      // of the selected chapter should discard an explicit choice.
      const moved = Math.abs(window.scrollY - lastScroll) > 0.5
      if (moved && performance.now() < scrollInputUntil && !chosenInView) chosen.current = ''
      lastScroll = window.scrollY
      setActiveSection(chosen.current || current)
      frame = 0
    }

    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateActiveSection)
    }

    const syncAnchor = () => {
      const target = document.getElementById(currentAnchorId())
      const section = target?.closest('section[id]')
      chosen.current = section?.id || ''
      scrollInputUntil = 0
      scheduleUpdate()
    }
    const registerScrollInput = () => {
      scrollInputUntil = performance.now() + 450
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || (event.target as Element)?.closest('input,button,[role="tab"],canvas,dialog')) return
      if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key)) registerScrollInput()
    }
    syncAnchor()
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate)
    window.addEventListener('hashchange', syncAnchor)
    window.addEventListener('pageshow', syncAnchor)
    window.addEventListener('wheel', registerScrollInput, { passive: true })
    window.addEventListener('touchmove', registerScrollInput, { passive: true })
    window.addEventListener('keydown', onKey)
    document.documentElement.addEventListener('pointerdown', onScrollbar)
    function onScrollbar(event: PointerEvent) {
      if (event.clientX >= document.documentElement.clientWidth) registerScrollInput()
    }
    return () => {
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
      window.removeEventListener('hashchange', syncAnchor)
      window.removeEventListener('pageshow', syncAnchor)
      window.removeEventListener('wheel', registerScrollInput)
      window.removeEventListener('touchmove', registerScrollInput)
      window.removeEventListener('keydown', onKey)
      document.documentElement.removeEventListener('pointerdown', onScrollbar)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <header className="site-header">
      <a className="wordmark" href="#top" aria-label="ZY Parallax · 返回首屏"><BrandGlyph /><span className="brand-name">Parallax</span></a>
      <nav id="main-navigation" aria-label="主导航">
        <ul className="navigation-list">
          {navigation.map((item) => {
            const isActive = activeSection === item.href.slice(1)
            return (
              <li key={item.href}>
                <a
                  href={item.href}
                  className={isActive ? 'is-active' : ''}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={() => { chosen.current = item.href.slice(1); setActiveSection(chosen.current) }}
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
            <label key={tone.id} data-tone={tone.id}>
              <input type="radio" name="site-palette" value={tone.id} checked={palette === tone.id} onChange={() => setPalette(tone.id)} />
              <span className="header-swatch" aria-hidden="true" />{tone.name}
            </label>
          ))}
        </fieldset>
        <a className="header-github" href={profile.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={15} aria-hidden="true" /></a>
      </div>
    </header>
  )
}
