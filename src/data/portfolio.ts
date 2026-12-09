import { mtg } from './mtg'

export type ProjectLink = {
  label: string
  href: string
}

export type Project = {
  id: string
  title: string
  chineseTitle: string
  description: string
  status: '规划中' | '开发中' | '已上线' | '实验中' | '可演示'
  visual: 'site' | 'ecosystem' | 'generic' | 'product'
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
  mtg,
  {
    id: 'zy-parallax',
    title: 'ZY Parallax',
    chineseTitle: '个人作品集网站',
    description: '将独立软件与实时生成艺术收进同一个作品集。在首页移动光线，观察金属曲壳的起伏，再到画廊拖动涡旋，改变流线的方向。',
    status: '已上线',
    visual: 'site',
    tags: ['React', 'TypeScript', 'Three.js', 'GitHub Pages'],
    links: [
      {
        label: '查看源码',
        href: 'https://github.com/yangzirui50-hash/yangzirui50-hash.github.io',
      },
    ],
  },
  {
    id: 'dragon-universe',
    title: 'Dragon Universe',
    chineseTitle: '',
    description: '',
    status: '规划中',
    visual: 'ecosystem',
    tags: [],
    links: [],
  },
]
