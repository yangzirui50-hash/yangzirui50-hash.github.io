import SectionHeader from '../components/SectionHeader'
import { profile } from '../data/portfolio'

export default function Contact() {
  return (
    <section id="contact" className="content-section">
      <SectionHeader index="05" title="Contact" chineseTitle="联系" />
      <p>欢迎围绕软件开发、项目合作与视觉创作进行交流。</p>
      <address className="contact-links">
        <a href={`mailto:${profile.email}`}>{profile.email}</a>
        <a href={profile.github} target="_blank" rel="noreferrer">GitHub ↗</a>
      </address>
    </section>
  )
}
