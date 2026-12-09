import { useRef, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Orbit } from 'lucide-react'
import PhaseViewer from '../components/PhaseViewer'
import { profile } from '../data/portfolio'
import { phaseViews, type PhaseAngle } from '../data/exhibits'
import { usePalette } from '../hooks/usePalette'

export default function Hero() {
  const [exploring, setExploring] = useState(false)
  const [angle, setAngle] = useState<PhaseAngle>('front')
  const { palette } = usePalette()
  const views = phaseViews(palette)
  const view = angle === 'front' ? views[0] : views[1]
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
      <figure className="phase-study">
        <button className="phase-art" type="button" tabIndex={-1} aria-haspopup="dialog" aria-label="在三维展台中查看 Phase Form" onClick={() => setExploring(true)}>
          <span className="phase-aura" aria-hidden="true" />
          <img className="phase-cover" src={view.src} width={view.width} height={view.height} alt={view.alt} fetchPriority="high" />
        </button>
        <figcaption className="phase-caption">
          <div className="phase-label"><strong>Phase Form</strong><span>折板雕塑</span></div>
          <div className="phase-angles" role="group" aria-label="雕塑静帧视角">{views.map(study =>
            <button type="button" key={study.id} aria-pressed={angle === study.id} onClick={() => setAngle(study.id)}>{study.title}</button>
          )}</div>
          <button ref={opener} className="phase-enter" type="button" aria-haspopup="dialog" onClick={() => setExploring(true)}><Orbit size={17} aria-hidden="true" />进入 3D</button>
        </figcaption>
      </figure>
      {exploring && <PhaseViewer initialAngle={angle} onClose={() => { setExploring(false); opener.current?.focus({preventScroll: true}) }} />}
    </section>
  )
}
