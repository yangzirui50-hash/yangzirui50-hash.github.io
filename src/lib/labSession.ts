import type { FlowView } from './galleryLinks'
import { flowLink } from './galleryLinks'

export const phases = [
  ['曲线', 'Curve', '一条闭合的线', '先确定花瓣的外轮廓。让曲线首尾相接，光点绕过一周时就不会突然消失。'],
  ['展面', 'Surface', '把线展开成面', '沿主线向两侧展开。保留稀疏的横线，让带面的宽度和朝向都看得清。'],
  ['扭转', 'Twist', '让带面翻转', '把涡旋强度拉高，看看宽面怎样翻成细边。交叉处的线条先全部保留。'],
  ['光照', 'Light', '用光拉开前后', '压低背面亮度，收住侧边聚集的强光。前后两层能分开，细线也保留下来。'],
  ['成图', 'Bloom', '让颜色沿曲面绽开', '色带沿曲面逐层染入，粒子顺着纹路流动。切到「粒子轨迹」就能追一颗光点。'],
] as const

export type LabMode = 'process' | 'depth' | 'mesh' | 'tracks' | 'tone'
export type LabSession = {
  view: FlowView
  mode: LabMode
  split: number
  stage: number
  particle: number
}

export function newLab(view: FlowView, query = new URLSearchParams()): LabSession {
  const mode = query.get('lab')
  function read(name: string, max: number, fallback: number) {
    const value = query.get(name)
    return value && /^\d{1,4}$/.test(value) && Number(value) <= max ? Number(value) : fallback
  }
  return {
    view, mode:mode === 'mesh' || mode === 'tracks' || mode === 'depth' || mode === 'tone' ? mode : 'process',
    split:read('split', 100, 50), stage:read('stage', 4000, 0) / 1000, particle:read('particle', 429, 48),
  }
}

export function labLink({ mode, view, split, stage, particle }: LabSession) {
  return flowLink(view) + '&lab=' + mode + '&split=' + split +
    '&stage=' + Math.round(stage * 1000) + '&particle=' + particle
}
