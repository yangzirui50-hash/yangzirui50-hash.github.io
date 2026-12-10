import { useState } from 'react'
import SectionHeader from '../components/SectionHeader'
import { getSkillsView, skillCategoryLabels, skills } from '../data/skills'
import type { SkillFilter } from '../data/skills'

export default function Capabilities() {
  const [filter, setFilter] = useState<SkillFilter>('all')
  const [expanded, setExpanded] = useState(false)
  const { filtered, visible, hasMore } = getSkillsView(skills, filter, expanded)
  const sources = [...new Set(visible.map(skill => skill.project))]
  const categories = Object.keys(skillCategoryLabels) as SkillFilter[]
  const showControls = skills.length > 6

  const changeFilter = (nextFilter: SkillFilter) => {
    setFilter(nextFilter)
    setExpanded(false)
  }

  return (
    <section id="capabilities" className="content-section chapter" aria-label="Capabilities · 能力与工具">
      <SectionHeader title="Capabilities" chineseTitle="能力与工具" />
      {showControls && (
        <div className="skill-controls">
          <div className="skill-filters" role="group" aria-label="按类别筛选技能">
            {categories.map((category) => {
              const count = category === 'all' ? skills.length : skills.filter((skill) => skill.category === category).length
              if (count === 0) return null
              return (
                <button key={category} type="button" aria-pressed={filter === category} aria-controls="skill-grid" onClick={() => changeFilter(category)}>
                  {skillCategoryLabels[category]} <span>{count}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
      <div id="skill-grid">
        {sources.map(project => {
          const heading = project ? `《${project}》动画制作` : '编程与开发基础'
          return (
            <div className="skill-group" key={heading}>
              <h3>{heading}</h3>
              <ul className="skill-list" aria-label={heading}>
                {visible.filter(skill => skill.project === project).map(skill => (
                  <li key={skill.name} data-category={skill.category}>
                    <div className="skill-name">
                      <h4>{skill.name}</h4>
                      {skill.status && <span>{skill.status}</span>}
                    </div>
                    <p>{skill.note}</p>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
      {showControls && hasMore && (
        <button className="skills-toggle" type="button" aria-expanded={expanded} aria-controls="skill-grid" onClick={() => setExpanded((value) => !value)}>
          {expanded ? '收起至 6 项 ↑' : `展开全部 ${filtered.length} 项 ↓`}
        </button>
      )}
    </section>
  )
}
