import type { Project } from './portfolio'

export const mtg = {
  id: 'mtg-vault',
  title: 'MTG Vault',
  chineseTitle: '秘藏 · 万智牌收藏账本',
  description: '用系列和编号区分同名卡的不同印次，再把每张卡连到购入批次。从今天的收藏估值，可以追溯当初的买入记录与持仓盈亏。',
  status: '可演示',
  visual: 'product',
  tags: ['React', 'TypeScript', 'Cloudflare D1'],
  links: [{ label: '查看项目案例', href: '/projects/mtg-vault/' }],
  demo: '/projects/mtg-vault/media/brief.mp4',
  portrait: '/projects/mtg-vault/media/brief-portrait.mp4',
  poster: '/projects/mtg-vault/media/brief.webp',
  verticalPoster: '/projects/mtg-vault/media/brief-portrait.webp',
  galleryFilm: '/projects/mtg-vault/media/gallery.mp4',
  galleryPoster: '/projects/mtg-vault/media/gallery.webp',
} satisfies Project & {
  demo: string; portrait: string; poster: string; verticalPoster: string
  galleryFilm: string; galleryPoster: string
}

// The v35 film and v1.2 screenshots tell separate stories.
export const filmChapters = [
  { time: 0, title: '两种价格' },
  { time: 10, title: '核对入库' },
  { time: 20, title: '补查行情' },
  { time: 35, title: '收藏总值' },
]

export const galleryChapters = [
  { time: 0, title: '地牌光影' },
  { time: 19, title: '系列筛选' },
  { time: 24, title: '墨色连作' },
  { time: 39, title: '两种主题' },
]

export const vaultSteps = [
  {
    time: 0, title: '收藏概览',
    note: '这份示例账本有 4 张卡，2 张有报价，合计 2,400 元。缺价的两张不计入估值。',
    src: '/media/mtg-overview.webp', width: 1585, height: 892,
    alt: '收藏概览中的数量、参考估值与走势图',
  },
  {
    time: 10, title: '比较版本', interactive: true,
    note: '左右拖动分界线。两张卡的名字相同，编号却是 275 和 362，查价时要分开匹配。',
    src: '/media/mtg-printings.webp', width: 580, height: 464,
    alt: '2XM 系列 Mox Opal 的 275 号常规版与 362 号无边框版',
  },
  {
    time: 34, title: '收藏清单',
    note: '展开系列，检查每条记录的印次、语言、闪面、品相和数量。',
    src: '/media/mtg-collection.webp', width: 1585, height: 892,
    alt: '按系列列出卡牌版本与收藏规格的清单',
  },
  {
    time: 153, title: '盈亏走势',
    note: '选中一个日期，核对当日参考盈亏和对应的买入批次。没有报价的日期留空。',
    src: '/media/mtg-pnl.webp', width: 1424, height: 862,
    alt: '显示购入成本与参考盈亏历史的资产页',
  },
]
