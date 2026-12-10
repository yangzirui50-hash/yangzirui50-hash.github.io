import { ArrowUpRight, ChevronDown } from 'lucide-react'
import SectionHeader from '../components/SectionHeader'
import { skillAreas } from '../data/skills'
import './capabilities.css'

export default function Capabilities() {
  return (
    <section id="capabilities" className="content-section chapter" aria-label="Capabilities · 能力与工具">
      <SectionHeader title="Capabilities" chineseTitle="能力与工具" />
      <div className="cap-areas">
        {skillAreas.map((area, index) => (
          <div className="cap-area" key={area.title}>
            <details className="cap-details" name="capability-area" open={index === 0}>
              <summary>
                <h3><span>{area.title}</span><span className="cap-count">{area.skills.length} 项</span><ChevronDown size={15} aria-hidden="true" /></h3>
              </summary>
              <dl className="cap-tools" aria-label={area.title}>
                {area.skills.map(skill => (
                  <div key={skill.name}>
                    <dt>{skill.name}{skill.status && <small>{skill.status}</small>}</dt>
                    <dd>{skill.note}</dd>
                  </div>
                ))}
              </dl>
            </details>
            <p className="cap-example">
              <span>作品</span>
              {area.example.href ? (
                <a href={area.example.href}>{area.example.label}<ArrowUpRight size={13} aria-hidden="true" /></a>
              ) : area.example.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
