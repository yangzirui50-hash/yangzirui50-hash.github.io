import { Download } from 'lucide-react'
import { profile } from '../data/portfolio'
import SectionHeader from '../components/SectionHeader'
import BrandGlyph from '../components/BrandGlyph'

export default function About() {
  return (
    <section id="about" className="content-section about-section chapter" aria-label="About · 关于我">
      <SectionHeader title="About" chineseTitle="关于我" />
      <div className="about-body">
        <div className="about-identity">
          <div aria-hidden="true" className="identity-seal"><BrandGlyph /></div>
          <div>
            <h3>{profile.chineseName} <span>Zane Yang</span></h3>
            <p>{profile.school} · 软件工程</p>
          </div>
        </div>
        <p className="about-intro">同一张万智牌出了多少个版本，每一张又花了多少钱？在 <a href="#mtg-vault">MTG Vault</a> 里，我把印次、价格和购买记录串成一本可以逐笔查阅的账本。</p>
        <p className="about-intro">我也做三维和影像，喜欢用代码探索光的运动。在 <a href="#gallery-flow">Vector Bloom</a> 里，拖动一束光，就能改变整片流场的走向。</p>
        <a className="folio-download" id="portfolio-pdf" href="/media/Zane-Yang-Portfolio.pdf" download="Zane-Yang-Portfolio.pdf">
          <Download size={17} aria-hidden="true" />下载单页作品集 <span>PDF</span>
        </a>
      </div>
    </section>
  )
}
