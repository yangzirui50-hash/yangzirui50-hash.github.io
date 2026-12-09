import type { Project } from './portfolio'

export const mtg = {
  id: 'mtg-vault',
  title: 'MTG Vault',
  chineseTitle: '秘藏 · 万智牌收藏账本',
  description: '用系列和编号区分同名卡的不同印次，再把每张卡连到购入批次。从今天的收藏估值，可以追溯当初的买入记录与持仓盈亏。',
  status: '可演示',
  visual: 'product',
  tags: ['React', 'TypeScript', 'Cloudflare D1'],
  links: [{ label: '浏览界面', href: '#gallery-mtg' }],
  edition: 'v1.2',
  demo: '/media/mtg-vault-v1.2-demo.mp4',
  poster: '/media/mtg-printings.webp',
} satisfies Project & { edition: string; demo: string; poster: string }
