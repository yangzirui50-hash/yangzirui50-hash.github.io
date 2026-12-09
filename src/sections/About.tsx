import { profile } from '../data/portfolio'
import SectionHeader from '../components/SectionHeader'

export default function About() {
  return (
    <section id="about" className="content-section about-section chapter" aria-label="About · 关于我">
      <SectionHeader title="About" chineseTitle="关于我" />
      <div className="about-body">
        <p className="about-intro">我是{profile.chineseName}，就读于{profile.school}软件工程专业。我关注软件如何组织复杂的信息，也喜欢用三维、图像和交互探索它们的另一种表达。</p>
        <dl className="about-facts">
          <div><dt>EDUCATION</dt><dd>{profile.school} · 软件工程</dd></div>
          <div><dt>PRACTICE</dt><dd>独立开发、交互设计、AI 视觉创作</dd></div>
        </dl>
      </div>
    </section>
  )
}
