import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import PhaseSculpture from '../components/PhaseSculpture'
import OrbitTrace from '../components/OrbitTrace'
import { profile } from '../data/portfolio'

export default function Hero() {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-space"><OrbitTrace /></div>
      <div className="hero-copy">
        <p className="hero-edition">
          <i aria-hidden="true" /> Zane Yang <span aria-hidden="true" /> {profile.chineseName}
        </p>
        <h1 id="hero-title">ZY <em>Parallax</em></h1>
        <p className="hero-bio">软件工程学生、独立开发者。<br />我做独立软件，也用代码雕刻光、形态与运动。</p>
        <div className="hero-actions">
          <a className="primary-link" href="#gallery">探索画廊 <ArrowDownRight size={19} aria-hidden="true" /></a>
          <a className="text-link" href="#projects">精选项目 <ArrowUpRight size={17} aria-hidden="true" /></a>
        </div>
      </div>
      <PhaseSculpture />
    </section>
  )
}
