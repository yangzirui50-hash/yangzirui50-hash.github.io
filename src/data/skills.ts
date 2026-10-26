export type SkillCategory = 'programming' | 'tools' | 'visual'
export type SkillFilter = 'all' | SkillCategory

export type Skill = {
  name: string
  status: '学习中' | '能够使用' | '比较熟悉'
  note: string
  category: SkillCategory
}

export const skillCategoryLabels: Record<SkillFilter, string> = {
  all: '全部',
  programming: '编程语言',
  tools: '开发工具',
  visual: '视觉创作',
}

export const skills: Skill[] = [
  { name: 'C', status: '学习中', note: '语言基础与编程思维', category: 'programming' },
  { name: 'Python', status: '学习中', note: '语言基础与实践练习', category: 'programming' },
  { name: 'Git', status: '学习中', note: '版本管理与协作基础', category: 'tools' },
]

export function getSkillsView(items: Skill[], filter: SkillFilter, expanded: boolean, limit = 6) {
  const filtered = filter === 'all' ? items : items.filter((skill) => skill.category === filter)
  return {
    filtered,
    visible: expanded ? filtered : filtered.slice(0, limit),
    hasMore: filtered.length > limit,
  }
}
