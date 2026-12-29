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
    exhibit?: string
    alt: string
    width: number
    height: number
    link?: ProjectLink
    actions?: { gallery: ProjectLink; source: ProjectLink }
  }
  reserved?: boolean
  caseStudy?: {
    summary: string
    role?: string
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

export const portfolioSource = 'https://github.com/yangzirui50-hash/yangzirui50-hash.github.io'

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
      summary: '万智牌收藏账本，按版本查价，逐笔记成本。',
      role: '我制定版本匹配与分批核算规则。',
      problem: '同版卡买了两次，怎样只改一笔？',
      outcome: '我把同版卡合并展示，买价逐笔保存。补录只改这笔成本，保留历史报价。',
      verification: '模拟补录时，买价从 1,000 元改为 800 元。估值不变，两期参考盈利各多 200 元。',
    },
  },
  {
    id: 'zy-parallax',
    title: 'ZY Parallax',
    chineseTitle: '个人作品集网站',
    description: '我独立设计并开发了这个作品集网站。精选项目介绍软件的设计与实现，交互画廊让访客直接体验三维作品与生成艺术。',
    status: '已上线',
    visual: 'site',
    tags: ['React', 'TypeScript', 'Three.js', 'Canvas', 'Vite'],
    links: [],
    caseStudy: {
      summary: '你正在浏览的个人作品集网站，收录软件项目和实时生成艺术。',
      problem: '手机屏幕有限，怎样讲清项目细节，又给作品留足交互空间？',
      outcome: '项目先读摘要，画廊先看作品。两者共用响应式轮播，三维场景按需加载、离屏暂停。',
      verification: 'GitHub Actions 在三种屏宽下测试关键交互，通过后自动发布到 GitHub Pages。',
    },
  },
  {
    id: 'palette-lab',
    title: 'Palette Lab',
    chineseTitle: '图片取色与配色工具',
    description: '从图片提取调色板，分配颜色角色，在网页和海报中预览配色，再导出设计变量与图片。',
    status: '已上线',
    visual: 'product',
    tags: ['React', 'TypeScript', 'Canvas', 'Web Worker'],
    links: [],
    preview: {
      src: '/media/palette-lab/workspace.webp', width: 1584, height: 891,
      alt: 'Palette Lab 从一幅紫色光场中提取出六个色组，按原图占比排列。',
      link: { label: '打开工作台', href: 'https://palette-lab.3476554092.workers.dev/' },
      actions: {
        gallery: { label: '体验取色', href: '#gallery-palette' },
        source: { label: '项目源码', href: 'https://github.com/yangzirui50-hash/palette-lab' },
      },
    },
    caseStudy: {
      summary: '从一张图提取配色，在网页与海报里预览效果。',
      problem: '图片里占比最大的颜色，适合用在文字上吗？',
      outcome: '按明度和彩度为背景、文字和强调色推荐配色。可以手动换色，检查文字与背景的对比度。',
      verification: '以离子紫光场为例，最深的色组约占 54.4%。手动补色后，原图占比保持不变，可导出 CSS 变量、JSON 或 PNG。',
    },
  },
  {
    id: 'qiaocheng',
    title: 'Qiao Cheng',
    chineseTitle: '乔澄 · 游戏角色',
    description: '设计吉他手乔澄时，我反复打磨了她的侧脸。拉近镜头，移动光源，看看眉骨和眼睑之间的起伏。',
    status: '开发中',
    visual: 'product',
    tags: ['Unity 6', '3D', '角色设计', '面部建模', '游戏角色', '实时渲染', 'WebGL'],
    links: [],
    preview: {
      src: '/projects/qiaocheng/r134-10/cover.webp', width: 1600, height: 900,
      exhibit: '/projects/qiaocheng/?embed=1',
      alt: '吉他手乔澄，Unity 实机近景。',
      link: { label: '进入完整展台', href: '/projects/qiaocheng/' },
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
