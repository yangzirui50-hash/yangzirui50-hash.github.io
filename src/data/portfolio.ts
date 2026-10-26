export type ProjectLink = {
  label: string
  href: string
}

export type Project = {
  id: string
  title: string
  chineseTitle: string
  description: string
  status: '规划中' | '开发中' | '已上线' | '实验中'
  visual: 'site' | 'ecosystem' | 'generic'
  tags: string[]
  links: ProjectLink[]
}

export type Artwork = {
  id: string
  title: string
  year: string
  category: string
  description: string
  src: string
  alt: string
  featured?: boolean
}

export const profile = {
  englishName: 'ZANE',
  chineseName: '杨梓睿',
  school: '成都理工大学',
  email: '3476554092@qq.com',
  github: 'https://github.com/yangzirui50-hash',
  statement: '以代码构建，以视觉探索。',
  roles: ['Software Engineering Student', 'Independent Developer', 'AI Art Creator'],
}

// Stable practice areas, not a project list. Individual projects live in Projects only.
export const practiceAreas = [
  { id: '01', title: '软件工程与系统构建' },
  { id: '02', title: '独立产品与交互体验' },
  { id: '03', title: 'AI 美术与视觉实验' },
]

// Add artworks here later. The gallery renders from this list without a fixed item count.
export const artworks: Artwork[] = []

export const projects: Project[] = [
  {
    id: '01',
    title: 'Personal Portfolio',
    chineseTitle: '个人作品集网站',
    description: '用于整理软件项目、视觉实验与公开联系信息的个人网站。',
    status: '开发中',
    visual: 'site',
    tags: ['React', 'TypeScript', 'GitHub Pages'],
    links: [
      {
        label: 'View repository',
        href: 'https://github.com/yangzirui50-hash/yangzirui50-hash.github.io',
      },
    ],
  },
  {
    id: '02',
    title: 'Dragon Universe',
    chineseTitle: '龙族世界观网站',
    description: '一个规划中的综合性世界观网站，未来计划整合角色、势力、时间线、视觉设定与关联检索，逐步形成完整的内容生态。',
    status: '规划中',
    visual: 'ecosystem',
    tags: ['Content Architecture', 'Worldbuilding', 'Web Experience'],
    links: [],
  },
]

export const skills = [
  { name: 'C', status: '学习中', note: '语言基础与编程思维' },
  { name: 'Python', status: '学习中', note: '语言基础与实践练习' },
  { name: 'Git', status: '学习中', note: '版本管理与协作基础' },
]
