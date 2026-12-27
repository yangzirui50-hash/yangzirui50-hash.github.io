import { useLayoutEffect } from 'react'
import { currentAnchorId, replaceAnchor } from '../lib/anchor'
import '../sections.css'
import '../interactions.css'
import SiteHeader from '../sections/SiteHeader'
import Hero from '../sections/Hero'
import About from '../sections/About'
import Gallery from '../sections/Gallery'
import Projects from '../sections/Projects'
import Capabilities from '../sections/Capabilities'
import Contact from '../sections/Contact'
import ScrollProgress from '../components/ScrollProgress'
import BrandGlyph from '../components/BrandGlyph'
import { ArrowUp } from 'lucide-react'
import { useSectionReveal } from '../hooks/useSectionReveal'

export default function Home() {
  useSectionReveal()
  useLayoutEffect(() => {
    // On a direct visit React may mount the target after the browser resolves the fragment.
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    // The browser can resolve :target before the React tree exists. Mark the
    // real destination on first mount as well as on in-page navigation.
    let marked: HTMLElement | null = null
    function markProfile() {
      const target = document.getElementById(currentAnchorId())
      const next = target?.closest('.profile-chapters') ? target : null
      if (next === marked) return
      marked?.removeAttribute('data-located')
      marked = next
      marked?.setAttribute('data-located', '')
    }
    function revealAnchor() {
      const target = document.getElementById(currentAnchorId())
      // A direct sculpture link already has the correct poster in the
      // initial layout. Keep that position if the controls also fit.
      const study = target?.closest('.phase-study')
      if (study && window.scrollY === 0 && study.getBoundingClientRect().bottom <= window.innerHeight) return
      target?.scrollIntoView({ block:'start', behavior:'instant' })
    }
    markProfile()
    if (location.hash && navigation?.type !== 'back_forward') revealAnchor()
    // A fragment carrying gallery settings has no exact matching DOM ID.
    function linkedView() {
      markProfile()
      if (location.hash.includes('?')) revealAnchor()
    }
    // Following the same URL again does not fire a native hashchange.
    function repeat(event: MouseEvent) {
      if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
      const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null
      if (!(link instanceof HTMLAnchorElement) || link.target) return
      if (link.matches('.case-open-gallery[aria-haspopup="dialog"]')) {
        // Only this same-tab CTA has a project to return to. Copied URLs,
        // new tabs and search use the ordinary gallery return path.
        event.preventDefault()
        replaceAnchor('zy-parallax')
        const oldURL = location.href
        history.pushState({ labCaller:'zy-parallax', scrollY:window.scrollY }, '', link.href)
        window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL:link.href }))
        return
      }
      if (link.href === location.href) {
        window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL:link.href, newURL:link.href }))
      }
    }
    document.addEventListener('click', repeat)
    window.addEventListener('popstate', markProfile)
    window.addEventListener('hashchange', linkedView)
    window.addEventListener('showcasechange', markProfile)
    return () => {
      document.removeEventListener('click', repeat)
      window.removeEventListener('popstate', markProfile)
      window.removeEventListener('hashchange', linkedView)
      window.removeEventListener('showcasechange', markProfile)
      marked?.removeAttribute('data-located')
    }
  }, [])
  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">跳至主要内容</a>
      <ScrollProgress />
      <SiteHeader />
      <main id="main-content">
        <Hero />
        <Gallery />
        <Projects />
        <div className="profile-chapters">
          <About />
          <Capabilities />
        </div>
        <Contact />
      </main>
      <footer className="site-footer">
        <p><BrandGlyph />© 2026 Zane Yang · 杨梓睿</p>
        <a href="#top">返回顶部 <ArrowUp size={15} aria-hidden="true" /></a>
      </footer>
    </div>
  )
}
