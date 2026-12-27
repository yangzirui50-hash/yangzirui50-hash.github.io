import type { Palette } from '../hooks/usePalette'
import type { PhaseAngle, Sculpture } from '../data/exhibits'
import { galleryAnchors, vaultViews } from '../data/exhibits'
import { currentAnchorId } from './anchor'

export const flowShapes = [
  { id: 'bloom', label: '涡旋' },
  { id: 'halo', label: '星环' },
  { id: 'wings', label: '双翼' },
] as const
export type FlowShape = (typeof flowShapes)[number]['id']
export type Moment = { time: number; x: number; y: number; spin: number }
export const firstMoment = (): Moment => ({ time: 0, x: .5, y: .5, spin: 0 })
export type FlowView = { shape: FlowShape; strength: number; palette: Palette; moment: Moment }
export type FoldView = { work: Sculpture; angle: PhaseAngle; split: number }
export type PrintView = { selected: number; split: number }
export type ColorView = { sample?: Palette; swatch: number }
type SharedView =
  | { id: 'palette'; view: ColorView }
  | { id: 'flow'; view: FlowView }
  | { id: 'fold'; view: FoldView }
  | { id: 'mtg'; view: PrintView }

// Keep all settings in the fragment. The host receives an ordinary request for /.
function numberIn(query: URLSearchParams, name: string, min: number, max: number, fallback: number) {
  const value = query.get(name)
  if (!value || !/^-?\d{1,9}(\.\d{1,8})?$/.test(value)) return fallback
  const n = Number(value)
  return n >= min && n <= max ? n : fallback
}

export function readGalleryLink(): SharedView | undefined {
  const hash = location.hash
  const index = hash.indexOf('?')
  if (hash === '#' + galleryAnchors.mtg) return { id:'mtg', view:{ selected:0, split:50 } }
  if (hash === '#' + galleryAnchors.palette) return { id:'palette', view:{ swatch:5 } }
  if (index < 1 || hash.length > 480) return
  const query = new URLSearchParams(hash.slice(index + 1))
  const split = Math.round(numberIn(query, 'split', 0, 100, 50))
  const id = currentAnchorId()
  if (id === galleryAnchors.palette) {
    const sample = query.get('sample')
    return { id:'palette', view:{
      sample: sample === 'solar' || sample === 'ion' ? sample : undefined,
      swatch: Math.round(numberIn(query, 'swatch', 1, 6, 6)) - 1,
    }}
  }
  if (id === galleryAnchors.fold) return { id:'fold', view: {
    work: query.get('work') === 'iris' ? 'iris' : 'phase',
    angle: query.get('angle') === 'side' ? 'side' : 'front', split,
  }}
  if (id === galleryAnchors.mtg) return { id:'mtg', view: {
    selected: Math.max(0, vaultViews.findIndex(item => item.id === query.get('image'))), split,
  }}
  if (id !== galleryAnchors.flow) return
  const shape = flowShapes.find(item => item.id === query.get('shape'))?.id
  const palette = query.get('color')
  if (!shape || (palette !== 'ion' && palette !== 'solar')) return
  return { id:'flow', view:{
    shape, palette, strength: Math.round(numberIn(query, 'strength', 0, 100, 60)) / 100,
    moment: {
      time: numberIn(query, 't', 0, 86_400, 0),
      x: numberIn(query, 'x', 0, 1, .5), y: numberIn(query, 'y', 0, 1, .5),
      spin: numberIn(query, 'spin', -1.5, 1.5, 0),
    },
  }}
}

export function flowLink({ shape, strength, palette, moment }: FlowView) {
  const num = (n: number) => String(Number(n.toFixed(6)))
  const query = new URLSearchParams({
    shape, color:palette, strength:String(Math.round(strength * 100)), t:num(moment.time),
    x:num(moment.x), y:num(moment.y), spin:num(moment.spin),
  })
  return galleryAnchors.flow + '?' + query
}
export function foldLink({ work, angle, split }: FoldView) {
  return galleryAnchors.fold + '?' + new URLSearchParams({ work, angle, split:String(split) })
}
export function printLink({ selected, split }: PrintView) {
  return galleryAnchors.mtg + '?' + new URLSearchParams({ image:vaultViews[selected].id, split:String(split) })
}
export function colorLink({ sample, swatch }: Required<ColorView>) {
  const params = new URLSearchParams({ sample })
  if (swatch !== 5) params.set('swatch', String(swatch + 1))
  return galleryAnchors.palette + '?' + params
}
