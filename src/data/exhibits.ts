import { mtg } from './mtg'
import type { Palette } from '../hooks/usePalette'

const vaultViews = [
  {
    id: 'overview',
    title: '收藏概览',
    description: '把收藏规模、参考总值和价值走势放在同一屏，先读全貌，再查看每张卡牌的记录。',
    src: '/media/mtg-overview.webp',
    alt: '秘藏的收藏概览界面，上方并列展示参考总值、盈亏与卡牌数量，下方呈现价值走势。',
    width: 1585,
    height: 892,
  },
  {
    id: 'collection',
    title: '卡牌清单',
    description: '按系列展开收藏，逐张核对卡牌的印次、语言、闪面和品相。',
    src: '/media/mtg-collection.webp',
    alt: '我的卡牌界面将评级卡与裸卡分组，逐行列出版本、收藏规格、数量和价格依据。',
    width: 1585,
    height: 892,
  },
  {
    id: 'pnl',
    title: '资产与盈亏',
    description: '按日期核对批次成本与参考盈亏，缺少报价的日期保留空白。',
    src: '/media/mtg-pnl.webp',
    alt: '资产与盈亏界面用时间走势图展示已有历史报价，保留缺少报价的日期。',
    width: 1424,
    height: 862,
  },
]

export type PhaseAngle = 'front' | 'side'

export const parallaxViews = {
  ion: {
    id: 'ion', title: '离子紫首页',
    description: '紫、粉、蓝的高光沿着金属曲面展开，画廊里的流线延续同一组色彩。',
    src: '/media/zy-parallax-project.webp', width: 1440, height: 900,
    alt: 'ZY Parallax 离子紫首页，左侧是个人简介，右侧是紫蓝色金属曲壳，下方为交互画廊。',
  },
  solar: {
    id: 'solar', title: '日冕橙首页',
    description: '日冕橙让同一件雕塑呈现珊瑚红和琥珀色反光，导航与画廊的强调色也随之改变。',
    src: '/media/zy-parallax-solar.webp', width: 1440, height: 900,
    alt: 'ZY Parallax 日冕橙首页，金属雕塑和画廊流线呈现暖橙、金黄与珊瑚红。',
  },
} as const

export function phaseViews(palette: Palette) {
  return [
    {
      id: 'front',
      title: '正面',
      description: '目光沿着翻起的前缘绕过中央空洞，再落到后方起伏的金属曲面。',
      src: `/media/vesper-${palette}-front.webp`,
      alt: 'Phase Form 正面，一片悬浮的金属曲壳向上翻卷，透过大小不一的孔隙可以看到后壁。',
      width: 1320,
      height: 1020,
    },
    {
      id: 'side',
      title: '侧面',
      description: '转到侧面，近处的弧脊从开口前方掠过。背光的内壁勾出孔洞的深度。',
      src: `/media/vesper-${palette}-side.webp`,
      alt: 'Phase Form 侧面，弧形边缘前后交错，一道高光沿孔洞边缘延伸到内壁。',
      width: 1320,
      height: 1020,
    },
  ] as const
}

export function getExhibits(palette: Palette) {
  const sculptureViews = phaseViews(palette)
  return {
    flow: {
      id: 'flow',
      title: 'Vector Bloom',
      thumbnail: `/media/vector-bloom-${palette}.webp`,
    },
    mtg: {
      id: 'mtg',
      title: mtg.title,
      subtitle: mtg.chineseTitle,
      medium: '产品界面 / 示例数据',
      thumbnail: vaultViews[0].src,
      views: vaultViews,
      link: '#mtg-vault',
      linkLabel: '项目详情',
    },
    parallax: {
      id: 'parallax',
      title: 'ZY Parallax',
      subtitle: '个人作品集网站',
      medium: '网页设计 / 交互作品',
      thumbnail: parallaxViews[palette].src,
      views: Object.values(parallaxViews),
      link: '#zy-parallax',
      linkLabel: '项目详情',
    },
    phase: {
      id: 'phase',
      title: 'Phase Form',
      subtitle: '曲壳雕塑',
      medium: '数字艺术 / 三维渲染',
      thumbnail: sculptureViews[0].src,
      views: sculptureViews,
    },
  } as const
}

export type ExhibitId = keyof ReturnType<typeof getExhibits>
export type Exhibit = ReturnType<typeof getExhibits>[Exclude<ExhibitId, 'flow'>]
