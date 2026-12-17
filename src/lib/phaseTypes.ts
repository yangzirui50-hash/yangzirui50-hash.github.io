import type { Palette } from '../hooks/usePalette'
import type { Sculpture } from '../data/exhibits'

// Only serializable camera and input values cross the thread boundary.
// The mesh, shader, environment and drawing buffer stay with the renderer.
export interface StudioFrame {
  work: Sculpture
  palette: Palette
  width: number
  height: number
  aspect: number
  halfHeight: number
  position: [number, number, number]
  rotation: [number, number, number, number]
  zoom: number
  phase: number
  aperture: number
  lightX: number
  lightY: number
  hitX: number
  hitY: number
  hover: boolean
  aim: boolean
  ease: number
  preview: boolean
  geometry?: ArrayBuffer
  precision?: ArrayBuffer
  lighting?: ArrayBuffer
}

export interface StudioRenderer {
  draw(frame: StudioFrame): Promise<boolean>
  dispose(): void
}

export type StudioRequest =
  | { type: 'start'; canvas: OffscreenCanvas }
  | { type: 'preparePhase' }
  | { type: 'draw'; frame: StudioFrame }

export type StudioReply =
  | { type: 'painted'; moving: boolean }
  | { type: 'unavailable' | 'lost' | 'failed' }
