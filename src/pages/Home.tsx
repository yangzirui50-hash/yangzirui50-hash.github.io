import '../App.css'
import SiteHeader from '../sections/SiteHeader'
import Hero from '../sections/Hero'
import About from '../sections/About'
import Gallery from '../sections/Gallery'
import Projects from '../sections/Projects'
import Capabilities from '../sections/Capabilities'
import Contact from '../sections/Contact'

export default function Home() {
  return (
    <div className="site-shell">
      <SiteHeader />
      <main>
        <Hero />
        <About />
        <Gallery />
        <Projects />
        <Capabilities />
        <Contact />
      </main>
      <footer className="site-footer">
        <p>© 2026 Zane Yang</p>
        <a href="#top">Back to top ↑</a>
      </footer>
    </div>
  )
}
