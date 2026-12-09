import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import PhaseSculpture from '../components/PhaseSculpture'
import { profile } from '../data/portfolio'

export default function Hero() {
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
      <PhaseSculpture />
    </section>
  )
}
