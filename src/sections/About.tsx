import SectionHeader from '../components/SectionHeader'
import { profile } from '../data/portfolio'

export default function About() {
  return (
    <section id="about" className="content-section">
      <SectionHeader index="01" title="About" chineseTitle="关于我" />
      <p className="about-intro">
        {profile.chineseName}，{profile.school}软件工程学生。关注软件开发、独立产品与视觉表达，正在持续积累可公开展示的项目与作品。
      </p>
    </section>
  )
}
