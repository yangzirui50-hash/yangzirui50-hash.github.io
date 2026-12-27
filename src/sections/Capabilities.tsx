import { useLayoutEffect } from 'react'
import { Aperture, ArrowUpRight, ChevronDown, Code2, Film } from 'lucide-react'
import SectionHeader from '../components/SectionHeader'
import { skillAnchor, skillAreas } from '../data/skills'
import { currentAnchorId } from '../lib/anchor'
import './capabilities.css'

const icons = [Code2, Aperture, Film]
export default function Capabilities() {
  useLayoutEffect(() => {
    function reveal() {
      const target = document.getElementById(currentAnchorId())
      const group = target?.closest<HTMLDetailsElement>('details.cap-details')
      if (group) group.open = true
    }
    reveal()
    window.addEventListener('hashchange', reveal)
    return () => window.removeEventListener('hashchange', reveal)
  }, [])

  return (
    <section id="capabilities" className="content-section chapter" aria-label="Capabilities · 能力与工具">
      <SectionHeader title="Capabilities" chineseTitle="能力与工具" />
      <div className="cap-areas">
        {skillAreas.map((area, index) => {
          const Icon = icons[index] ?? Code2
          return <details id={'skills-' + index} key={area.title} className="cap-details" name="capability-area" open={index === 0}
            onToggle={e => {
              const row = e.currentTarget
              if (!row.open || !row.querySelector('summary:focus')) return
              const header = document.querySelector('.site-header')
              if (header && row.getBoundingClientRect().top < header.getBoundingClientRect().bottom) row.scrollIntoView({ block:'start' })
            }}>
            <summary>
              <h3>
                <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
                <span>{area.title}</span><span className="cap-count">{area.skills.length} 项</span>
                <ChevronDown size={16} aria-hidden="true" />
              </h3>
            </summary>
            <dl className="cap-tools" aria-label={area.title}>
              {area.skills.map(skill => (
                <div key={skill.name} id={skillAnchor(skill.name)} tabIndex={-1}>
                  <dt>{skill.name}{skill.status && <small>{skill.status}</small>}</dt>
                  <dd>{skill.note}</dd>
                </div>
              ))}
            </dl>
            <p className="cap-example">
              <span>关联作品</span>
              {area.examples.map(example => example.href ? (
                <a key={example.href} href={example.href}>{example.label}<ArrowUpRight size={14} aria-hidden="true" /></a>
              ) : example.label)}
            </p>
          </details>
        })}
      </div>
    </section>
  )
}
