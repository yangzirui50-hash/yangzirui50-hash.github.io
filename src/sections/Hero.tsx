import { useRef, useState, type PointerEvent } from 'react'
import { ArrowDownRight, ArrowUpRight, Orbit } from 'lucide-react'
import PhaseViewer from '../components/PhaseViewer'
import { profile } from '../data/portfolio'

function moveReflection(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse' || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return
  const figure = event.currentTarget
  const bounds = figure.getBoundingClientRect()
  const x = (event.clientX - bounds.left) / bounds.width - 0.5
  const y = (event.clientY - bounds.top) / bounds.height - 0.5
  figure.style.setProperty('--phase-yaw', `${(x * 7).toFixed(2)}deg`)
  figure.style.setProperty('--phase-pitch', `${(-y * 5).toFixed(2)}deg`)
}

export default function Hero() {
  const [exploring, setExploring] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="hero-edition"><i aria-hidden="true" />SOFTWARE <span>×</span> VISUAL ART</p>
        <h1 id="hero-title" aria-label="Zane Yang">ZANE<br /><em>YANG</em></h1>
        <p className="hero-bio"><strong>{profile.chineseName}</strong><span aria-hidden="true"> / </span>软件工程学生、独立开发者。<br />开发独立软件，也用代码探索形态、光与运动。</p>
        <div className="hero-actions">
          <a className="primary-link" href="#gallery">探索画廊 <ArrowDownRight size={18} aria-hidden="true" /></a>
          <a className="text-link" href="#projects">项目选集 <ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>
      </div>
      <figure className="phase-study" onPointerMove={moveReflection} onPointerLeave={event => {
        event.currentTarget.style.removeProperty('--phase-yaw')
        event.currentTarget.style.removeProperty('--phase-pitch')
      }}>
        <div className="phase-art">
          <div className="phase-aura" aria-hidden="true" />
          <img className="phase-cover" src="/media/flux-orbit.webp" width="1240" height="1000" alt="Phase Form，由一条连续的金属曲面绕成的三维结，表面映出冷紫、蓝和玫红色光带。" fetchPriority="high" />
        </div>
        <figcaption className="phase-caption">
          <div><strong>Phase Form</strong><span>参数化雕塑</span></div>
          <button ref={opener} className="phase-enter" type="button" aria-haspopup="dialog" onClick={() => setExploring(true)}><Orbit size={17} aria-hidden="true" />进入 3D</button>
        </figcaption>
      </figure>
      {exploring && <PhaseViewer onClose={() => { setExploring(false); opener.current?.focus({preventScroll: true}) }} />}
    </section>
  )
}
