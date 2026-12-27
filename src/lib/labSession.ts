import type { FlowView } from './galleryLinks'
import { flowLink } from './galleryLinks'

export const phases = [
  ['曲线', 'Curve', '一条闭合的线', '让曲线首尾相接。看三束光沿着闭合的轨道，逐渐向两侧分开。'],
  ['展面', 'Surface', '把线展开成面', '横线标出了带面的宽度。顺着网格，看看它怎样从正面翻到背面。'],
  ['扭转', 'Twist', '让带面翻转', '把涡旋强度拉高，看看宽面怎样翻成细边。交叉处的线条先全部保留。'],
  ['光照', 'Light', '用光拉开前后', '压低背面亮度，收住侧边聚集的强光。前后两层能分开，细线也保留下来。'],
  ['成图', 'Bloom', '让颜色沿曲面绽开', '色带沿曲面逐层染入，粒子顺着纹路流动。切到「粒子轨迹」就能追一颗光点。'],
] as const

export function describeStage(stage:number) {
  const index = Math.floor(stage)
  const phase = phases[index]
  const progress = stage === 4 ? 100 : Math.min(99, Math.round(stage * 25))
  const direction = Number.isInteger(stage) ? phase[0] : phase[0] + ' → ' + phases[index + 1][0]
  return { phase, progress, direction }
}

export type LabMode = 'process' | 'depth' | 'mesh' | 'tracks' | 'tone'
const studies = ['depth','mesh','tracks','tone'] as const
export type LabSession = {
  dividers:Partial<Record<LabMode, number>>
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
  const saved = query.get('panels')?.split('.') ?? []
  const dividers:LabSession['dividers'] = {}
  studies.forEach((id,i) => {
    const value = saved[i]
    if (/^\d{1,3}$/.test(value) && Number(value) <= 100) dividers[id] = Number(value)
  })
  return {
    view, dividers, mode:mode === 'mesh' || mode === 'tracks' || mode === 'depth' || mode === 'tone' ? mode : 'process',
    split:read('split', 100, 50), stage:read('stage', 4000, 0) / 1000, particle:read('particle', 429, 48),
  }
}

export function changeStudy(s:LabSession, mode:LabMode):LabSession {
  const dividers = { ...s.dividers, [s.mode]:s.split }
  return { ...s, mode, dividers, split:dividers[mode] ?? 50 }
}

export function labLink({ mode, view, split, stage, particle, dividers }: LabSession) {
  const saved = studies.map(id => id === mode ? 50 : dividers[id] ?? 50)
  return flowLink(view) + '&lab=' + mode + '&split=' + split +
    '&stage=' + Math.round(stage * 1000) + '&particle=' + particle +
    (saved.some(x => x !== 50) ? '&panels=' + saved.join('.') : '')
}
