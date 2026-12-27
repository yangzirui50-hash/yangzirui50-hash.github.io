import { Download } from 'lucide-react'
import { portfolioFile, profile } from '../data/portfolio'
import SectionHeader from '../components/SectionHeader'
import BrandGlyph from '../components/BrandGlyph'

export default function About() {
  return (
    <section id="about" className="content-section about-section chapter" aria-label="About · 关于我">
      <SectionHeader title="About" chineseTitle="关于我" />
      <div className="about-body">
        <div className="about-identity">
          <div aria-hidden="true" className="identity-seal">
            <svg viewBox="0 0 78 78" fill="none" className="identity-orbits">
              <ellipse cx="39" cy="39" rx="46" ry="22" transform="rotate(-38 39 39)" stroke="var(--accent)" opacity=".48" />
              <ellipse cx="39" cy="39" rx="46" ry="22" transform="rotate(-51 39 39)" stroke="var(--glint)" opacity=".32" />
            </svg>
            <BrandGlyph />
          </div>
          <div>
            <h3>{profile.chineseName} <span>{profile.fullName}</span></h3>
            <p>{profile.school} · {profile.major}</p>
          </div>
        </div>
        <p className="about-intro">同一张万智牌出了多少个版本，每一张又花了多少钱？在 <a href="#mtg-vault">MTG Vault</a> 里，我把印次、价格和购买记录串成一本可以逐笔查阅的账本。</p>
        <p className="about-intro">我也做三维和影像，喜欢用代码探索光的运动。在 <a href="#gallery-flow">Vector Bloom</a> 里拖动光束，定格喜欢的画面，再用 <a href="#palette-lab">Palette Lab</a> 提取配色，试着把它用在网页或海报上。</p>
        <a className="folio-download" id="portfolio-pdf" {...portfolioFile}>
          <Download size={17} aria-hidden="true" />下载单页作品集 <span>PDF</span>
        </a>
      </div>
    </section>
  )
}
