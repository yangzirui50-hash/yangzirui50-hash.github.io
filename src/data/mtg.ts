import type { Project } from './portfolio'

export const vaultFilms = {
  brief: { title: '收藏账本速览', subtitle: '从卡牌入库到整本估值', duration: '00:45' },
  story: { title: '版本与估值', subtitle: '两版闪电击，怎样算进总值', duration: '01:15' },
  lesson: { title: '补录买价', subtitle: '用收据回算历史盈亏', duration: '01:40' },
  gallery: { title: 'Alpha 经典卡展', subtitle: '从黑莲花到五色代表牌', duration: '00:48' },
} as const

const media = (file: string) => '/projects/mtg-vault/media/' + file + '?v=classic2'

export const mtg = {
  id: 'mtg-vault',
  title: 'MTG Vault',
  chineseTitle: '秘藏 · 万智牌收藏账本',
  description: '点选「虚空边域」，展开主牌库、指挥官和星际奇景三个子系列。按印次和闪面核对报价，再查看整本收藏的估值。',
  status: '可演示',
  visual: 'product',
  tags: ['React', 'TypeScript', 'Cloudflare D1'],
  links: [{ label: '查看项目案例', href: '/projects/mtg-vault/' }],
  demo: media('brief.mp4'),
  portrait: media('brief-portrait.mp4'),
  poster: media('brief.webp'),
  verticalPoster: media('brief-portrait.webp'),
  galleryFilm: media('gallery.mp4'),
  galleryPoster: media('gallery.webp'),
  briefTracks: { zh: media('brief.zh.vtt'), en: media('brief.en.vtt') },
  galleryTracks: { zh: media('gallery.zh.vtt'), en: media('gallery.en.vtt') },
} satisfies Project & {
  demo: string; portrait: string; poster: string; verticalPoster: string
  galleryFilm: string; galleryPoster: string
  briefTracks: Record<'zh' | 'en', string>; galleryTracks: Record<'zh' | 'en', string>
}

// Keep the film chapters independent from the four interactive sample screens.
export const filmChapters = [
  { time: 0, title: '收藏账本' },
  { time: 6, title: '按版本入库' },
  { time: 14, title: '按系列筛选' },
  { time: 23, title: '查看总值' },
  { time: 32, title: '核对成本' },
  { time: 41, title: '回到卡册' },
]

export const galleryChapters = [
  { time: 0, title: '黑莲花' },
  { time: 6, title: '撒拉天使' },
  { time: 12, title: '时间行走' },
  { time: 18, title: '黑暗祭礼' },
  { time: 24, title: '西瓦巨龙' },
  { time: 30, title: '天堂鸟' },
  { time: 36, title: '五色同展' },
  { time: 43, title: '回到卡册' },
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
