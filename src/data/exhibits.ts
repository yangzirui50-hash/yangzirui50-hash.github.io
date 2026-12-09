import { mtg } from './mtg'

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

const phaseViews = [
  {
    id: 'orbit',
    title: '正面轨迹',
    description: '从正面沿着反光带观察曲面，三处环绕的轮廓在交叠处形成前后关系。',
    src: '/media/flux-orbit.webp',
    alt: 'Phase Form 的第一视角，连续的金属曲带在深色空间中反射紫、粉与青色光线。',
    width: 1240,
    height: 1000,
  },
  {
    id: 'fold',
    title: '抬高视角',
    description: '抬高观察位置，跟随青色与紫色的反光看同一条曲带如何转折和穿过自身轮廓。',
    src: '/media/flux-fold.webp',
    alt: '从较高的角度观察同一件金属曲带雕塑，彩色反光强调交叠表面的深度。',
    width: 1240,
    height: 1000,
  },
]

export const exhibits = {
  flow: {
    id: 'flow',
    title: 'Vector Bloom',
    thumbnail: '/media/vector-bloom.webp',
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
    subtitle: '参数化光雕塑',
    medium: '数字艺术 / 三维渲染',
    thumbnail: phaseViews[0].src,
    views: phaseViews,
    link: '#top',
    linkLabel: '首屏互动',
  },
} as const

export type ExhibitId = keyof typeof exhibits
export type Exhibit = (typeof exhibits)['mtg' | 'phase']
