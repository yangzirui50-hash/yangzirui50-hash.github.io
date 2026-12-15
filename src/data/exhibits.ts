import type { Palette } from '../hooks/usePalette'
import { artworks } from './portfolio'

export const vaultViews = [
  { id: 'printings', title: '滑动对照', detail: '左右拖动分界线，看看同一张「蛋白玛珂」的插画和边框有何不同。' },
  { id: 'pair', title: '并排查看', detail: '两张卡同名、同系列，编号却不同。账本会按各自的编号查询价格。' },
  // Previously shared gallery links can still open the original interface details.
  {
    id: 'overview', title: '收藏估值', src: '/media/mtg-overview.webp', width: 1585, height: 892,
    mobile: '/media/mtg-value-detail.webp?v=2',
    alt: '示例收藏参考总值 2,400 元，4 张卡中有 2 张已计价，下方折线记录历次估值。',
    detail: '示例收藏中，2 张已取得参考价的卡合计 ¥2,400.00。',
  },
  {
    id: 'pnl', title: '参考盈亏', src: '/media/mtg-pnl.webp', width: 1424, height: 862,
    mobile: '/media/mtg-pnl-detail.webp?v=2',
    alt: '持仓参考盈亏走势图，在有记录的日期标注盈亏；选中日期的参考盈亏为 400 元。',
    detail: '选中日期有 2 张卡可核算盈亏，参考收益为 ¥400.00。',
  },
] as const

export type PhaseAngle = 'front' | 'side'
export type Sculpture = 'iris' | 'phase'
export const sculptureTitles = { iris: 'Iris Loop', phase: 'Phase Form' }

export const parallaxViews = {
  ion: {
    id: 'ion', title: '离子紫首页',
    description: '紫、粉、蓝的高光沿着金属曲面展开，画廊里的流线延续同一组色彩。',
    src: '/media/zy-parallax-project.webp', width: 1440, height: 900,
    alt: 'ZY Parallax 离子紫首页，左侧是个人简介，右侧是紫蓝色光带雕塑 Iris Loop，下方为视觉画廊。',
  },
  solar: {
    id: 'solar', title: '日冕橙首页',
    description: '日冕橙让同一件雕塑呈现珊瑚红和琥珀色反光，导航与画廊的强调色也随之改变。',
    src: '/media/zy-parallax-solar.webp', width: 1440, height: 900,
    alt: 'ZY Parallax 日冕橙首页，Iris Loop 和画廊流线呈现暖橙、金黄与珊瑚红。',
  },
} as const

export function phaseViews(palette: Palette, work: Sculpture = 'phase') {
  if (work === 'iris') return [
    { id: 'front', title: '正面', src: '/media/iris-' + palette + '-front.webp', width: 1320, height: 1020,
      alt: 'Iris Loop 正面，十二条珠光薄片随同一条曲线回环翻折。' },
    { id: 'side', title: '侧面', src: '/media/iris-' + palette + '-side.webp', width: 1320, height: 1020,
      alt: 'Iris Loop 侧面，光带前后交叠，弯曲的层间露出细密空隙。' },
  ] as const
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

export const galleryArtworks = new Map(artworks.map(art => ['art-' + art.id, art] as const))
export const galleryAnchors: Record<string, string> = {
  flow: 'gallery-flow', fold: 'gallery-fold', mtg: 'gallery-mtg',
  ...Object.fromEntries(Array.from(galleryArtworks.keys(), id => [id, 'gallery-' + id])),
}
export const galleryAliases = { 'gallery-phase': 'fold', 'gallery-parallax': 'fold' } as const

export function getExhibits(palette: Palette) {
  return [
    { id: 'flow', label: 'Vector Bloom', thumbnail: '/media/exhibit-flow-' + palette + '-thumb.webp' },
    { id: 'fold', label: '折面光场', thumbnail: '/media/exhibit-fold-' + palette + '-thumb.webp' },
    { id: 'mtg', label: '印次之间', thumbnail: '/media/exhibit-print-thumb.webp' },
    ...Array.from(galleryArtworks, ([id, art]) => ({ id, label: art.title })),
  ] as const
}
