import type { Project } from './portfolio'

export const mtg = {
  id: 'mtg-vault',
  title: 'MTG Vault',
  chineseTitle: '秘藏 · 万智牌收藏账本',
  description: '从一次卡牌入账开始，把印次、持仓与购入批次连在一起，让收藏者能从今天的估值追溯到当时的买入记录。',
  status: '可演示',
  visual: 'product',
  tags: ['React', 'TypeScript', 'Cloudflare D1'],
  links: [{ label: '浏览界面', href: '#gallery-mtg' }],
  edition: 'v1.2',
  demo: '/media/mtg-vault-v1.2-demo.mp4',
  poster: '/media/mtg-printings.webp',
} satisfies Project & { edition: string; demo: string; poster: string }
