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

export function phaseViews(palette: Palette) {
  return [
    {
      id: 'front',
      title: '正面',
      description: '金属折板顺着底部的脊线依次展开。沿着明亮的棱边，可以看见每一片怎样从相邻的阴影里抬起。',
      src: `/media/phase-${palette}-front.webp`,
      alt: 'Phase Form 正面，薄金属折板高低错落地展开，棱边的高光勾出扇面的轮廓。',
      width: 1320,
      height: 1020,
    },
    {
      id: 'side',
      title: '侧面',
      description: '从侧面沿折板之间的空隙望进去，近处的折面挡住一部分远处的棱线，显出层片之间的距离。',
      src: `/media/phase-${palette}-side.webp`,
      alt: 'Phase Form 侧面，薄板间的空隙和折面厚度在侧光下显现。',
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
    phase: {
      id: 'phase',
      title: 'Phase Form',
      subtitle: '折板雕塑',
      medium: '数字艺术 / 三维渲染',
      thumbnail: sculptureViews[0].src,
      views: sculptureViews,
    },
  } as const
}

export type ExhibitId = keyof ReturnType<typeof getExhibits>
export type Exhibit = ReturnType<typeof getExhibits>['mtg' | 'phase']
