import { useLayoutEffect } from 'react'
import { currentAnchorId } from '../lib/anchor'
import '../App.css'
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
    function revealAnchor() {
      document.getElementById(currentAnchorId())?.scrollIntoView({ block:'start', behavior:'instant' })
    }
    if (location.hash && navigation?.type !== 'back_forward') revealAnchor()
    // A fragment carrying gallery settings has no exact matching DOM ID.
    function linkedView() { if (location.hash.includes('?')) revealAnchor() }
    window.addEventListener('hashchange', linkedView)
    return () => window.removeEventListener('hashchange', linkedView)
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
