import SectionHeader from '../components/SectionHeader'
import { skills } from '../data/portfolio'

export default function Capabilities() {
  return (
    <section id="capabilities" className="content-section">
      <SectionHeader index="04" title="Capabilities" chineseTitle="能力与工具" />
      <ul className="skill-list">
        {skills.map((skill) => (
          <li key={skill.name}>
            <h3>{skill.name}</h3>
            <p>{skill.note}</p>
            <span>{skill.status}</span>
          </li>
        ))}
      </ul>
      <p className="section-note">能力状态随实际学习与实践持续更新。</p>
    </section>
  )
}
