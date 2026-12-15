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
  preview?: {
    src: string
    alt: string
    width: number
    height: number
    link?: ProjectLink
  }
  reserved?: boolean
  caseStudy?: {
    summary: string
    problem: string
    outcome: string
    verification?: string
  }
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
  fullName: 'Zane Yang',
  chineseName: '杨梓睿',
  school: '成都理工大学',
  major: '软件工程',
  email: '3476554092@qq.com',
  github: 'https://github.com/yangzirui50-hash',
  statement: '以代码构建，以视觉探索。',
  roles: ['Software Engineering Student', 'Independent Developer', 'AI Art Creator'],
}

export const portfolioFile = {
  href: '/media/Zane-Yang-Portfolio.pdf',
  download: 'Zane-Yang-Portfolio.pdf',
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
    ...mtg,
    caseStudy: {
      summary: '万智牌收藏账本，追踪买入成本与每日估值。',
      problem: '同名卡报价不同，漏记买价也会算错盈亏。',
      outcome: '按版本和闪面查价。补录收据时，只改对应批次的成本，保留当时的报价。',
      verification: '26 个回归脚本通过，覆盖缺价和批次核算。',
    },
  },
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
    caseStudy: {
      summary: '在个人作品集里操控三维雕塑与实时流场。',
      problem: '静态截图很难呈现流线的运动和曲面随光线变化的细节。',
      outcome: '用 Canvas 和 Three.js 实时绘制，让访客改变涡旋、调节曲面间距，还能分享定格画面。',
    },
  },
  {
    id: 'dragon-universe',
    reserved: true,
    title: 'Dragon Universe',
    chineseTitle: '',
    description: '',
    status: '规划中',
    visual: 'ecosystem',
    tags: [],
    links: [],
  },
]
