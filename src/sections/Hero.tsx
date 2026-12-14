import { ArrowDown, ArrowDownRight } from 'lucide-react'
import PhaseSculpture from '../components/PhaseSculpture'
import OrbitTrace from '../components/OrbitTrace'
import { profile } from '../data/portfolio'

export default function Hero() {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-space"><OrbitTrace /></div>
      <div className="hero-copy">
        <div className="hero-identity">
          <p className="hero-edition">{profile.chineseName} <span lang="en">{profile.fullName}</span></p>
          <p className="hero-school">{profile.school} · {profile.major}</p>
        </div>
        <h1 id="hero-title">ZY <em>Parallax</em></h1>
        <p className="hero-bio">我独立开发软件，也用代码创作实时生成艺术。</p>
        <div className="hero-actions">
          <a className="primary-link" href="#projects">查看精选项目 <ArrowDown size={18} aria-hidden="true" /></a>
          <a className="text-link" href="#gallery">探索画廊 <ArrowDownRight size={17} aria-hidden="true" /></a>
        </div>
      </div>
      <PhaseSculpture />
    </section>
  )
}
