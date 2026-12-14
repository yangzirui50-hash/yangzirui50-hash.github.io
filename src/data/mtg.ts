import type { Project } from './portfolio'

export const mtg = {
  id: 'mtg-vault',
  title: 'MTG Vault',
  chineseTitle: '秘藏 · 万智牌收藏账本',
  description: '用系列和编号区分同名卡的不同印次，再把每张卡连到购入批次。从今天的收藏估值，可以追溯当初的买入记录与持仓盈亏。',
  status: '可演示',
  visual: 'product',
  tags: ['React', 'TypeScript', 'Cloudflare D1'],
  links: [{ label: '对照卡牌印次', href: '#gallery-mtg?image=printings&split=50' }],
  edition: 'v1.2',
  demo: '/media/mtg-vault-v1.2-demo.mp4',
  poster: '/media/mtg-printings.webp',
} satisfies Project & { edition: string; demo: string; poster: string }

export const vaultSteps = [
  {
    time: 0, title: '收藏概览',
    note: '先看有多少张卡已取得报价。示例中的 4 张卡只有 2 张计入参考总值。',
    src: '/media/mtg-overview.webp', width: 1585, height: 892,
    alt: '收藏概览中的数量、参考估值与走势图',
  },
  {
    time: 10, title: '核对印次',
    note: '先核对系列，再看收藏编号。两张 Mox Opal 同属 2XM，编号分别是 275 和 362，卡面与报价可以不同。',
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
