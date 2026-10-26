import { useState } from 'react'
import SectionHeader from '../components/SectionHeader'
import { getSkillsView, skillCategoryLabels, skills } from '../data/skills'
import type { SkillFilter } from '../data/skills'

export default function Capabilities() {
  const [filter, setFilter] = useState<SkillFilter>('all')
  const [expanded, setExpanded] = useState(false)
  const { filtered, visible, hasMore } = getSkillsView(skills, filter, expanded)
  const categories = Object.keys(skillCategoryLabels) as SkillFilter[]
  const showControls = skills.length > 6

  const changeFilter = (nextFilter: SkillFilter) => {
    setFilter(nextFilter)
    setExpanded(false)
  }

  return (
    <section id="capabilities" className="content-section">
      <SectionHeader index="04" title="Capabilities" chineseTitle="能力与工具" />
      {showControls && (
        <div className="skill-controls">
          <div className="skill-filters" role="group" aria-label="按类别筛选技能">
            {categories.map((category) => {
              const count = category === 'all' ? skills.length : skills.filter((skill) => skill.category === category).length
              if (count === 0) return null
              return (
                <button key={category} type="button" aria-pressed={filter === category} onClick={() => changeFilter(category)}>
                  {skillCategoryLabels[category]} <span>{count}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
      <ul className="skill-list" id="skill-grid">
        {visible.map((skill) => (
          <li key={skill.name} data-category={skill.category}>
            <h3>{skill.name}</h3>
            <p>{skill.note}</p>
            <span>{skill.status}</span>
          </li>
        ))}
      </ul>
      {showControls && hasMore && (
        <button className="skills-toggle" type="button" aria-expanded={expanded} aria-controls="skill-grid" onClick={() => setExpanded((value) => !value)}>
          {expanded ? '收起至 6 项 ↑' : `展开全部 ${filtered.length} 项 ↓`}
        </button>
      )}
      <p className="section-note">能力状态随实际学习与实践持续更新。</p>
    </section>
  )
}
