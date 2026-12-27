import { useLayoutEffect, useRef, useState } from 'react'
import { createFluxSurface } from '../lib/fluxSurface'
import { createFluxPainter, type FluxFrame } from '../lib/fluxPainter'
import type { LabSession } from '../lib/labSession'

export type Point = { id:number; x:number; y:number }
type Drawing = Pick<LabSession,'view' | 'mode' | 'stage' | 'particle'> & { picking:boolean }

// A split moves a CSS clip, never geometry. The time axis and the tracking
// lens both use the original field renderer and a single on-demand worker.
export function useLabFrame({ view, mode, stage, particle }: LabSession, picking:boolean) {
  const [points, setPoints] = useState<Point[]>([])
  const region = useRef<HTMLDivElement>(null)
  const before = useRef<HTMLCanvasElement>(null)
  const after = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState<'drawing' | 'ready' | 'error'>('drawing')
  const invalidate = useRef<((next: Drawing) => void) | null>(null)
  const shown = useRef<FluxFrame | null>(null)
  useLayoutEffect(() => {
    const host = region.current!
    const left = before.current!
    const right = after.current!
    const cache = document.createElement('canvas')
    const staging = document.createElement('canvas')
    const renderer = createFluxSurface(staging)
    let current: Drawing
    let busy = false, disposed = false, pending = 0, revision = 0
    let primed = false
    function copy(target: HTMLCanvasElement, source: HTMLCanvasElement) {
      if (target.width !== source.width) target.width = source.width
      if (target.height !== source.height) target.height = source.height
      const context = target.getContext('2d', { alpha:false })
      if (!context) throw new Error('Canvas unavailable')
      context.drawImage(source, 0, 0)
    }
    async function render() {
      pending = 0
      const w = host.clientWidth, h = host.clientHeight
      if (disposed || !current || !w || !h) return
      busy = true
      const version = revision
      const { view, mode, stage, particle, picking } = current
      const frame: FluxFrame = {
        w, h, ratio:Math.min(window.devicePixelRatio || 1, 2.25, Math.sqrt(2_400_000 / (w * h))),
        shape:view.shape, strength:view.strength, palette:view.palette, ...view.moment,
        ...(mode === 'process' ? { build:stage } : mode === 'tracks' ? { tracked:particle } : {}),
      }
      try {
        if (mode === 'process' && !primed) {
          primed = true
          // The opening curve is inexpensive. Put it on screen immediately,
          // even on a cold GPU. The worker prepares its own full-colour passes.
          if (!shown.current && stage === 0) {
            const still = document.createElement('canvas')
            const ctx = still.getContext('2d', { alpha:false, willReadFrequently:true })
            if (ctx) {
              createFluxPainter(ctx)(frame)
              copy(right, still)
              host.dataset.preview = 'true'
            }
          }
          // Exercise the mesh, translucent lighting and particle paths on the
          // worker. A finished frame alone would not exercise all three.
          for (const build of [0, 2.5, 3.5]) {
            await renderer.draw({ ...frame, w:224, h:132, ratio:1, build })
            if (disposed || mode !== current.mode) return
          }
        }
        if (mode !== 'process') {
          const study: FluxFrame = mode === 'tone'
            ? { ...frame, palette:frame.palette === 'ion' ? 'solar' : 'ion' }
            : { ...frame, study:mode === 'depth' ? 'flat' : mode }
          await renderer.draw(study)
          if (disposed || mode !== current.mode) return
          copy(cache, staging)
        }
        await renderer.draw(frame)
        if (disposed || mode !== current.mode) return
        if (mode !== 'process') copy(left, cache)
        copy(right, staging)
        if (host.dataset.preview) delete host.dataset.preview
        shown.current = frame
        // Project once per frozen view, never on each mouse move. Fractional
        // coordinates also keep the hit targets aligned during a resize.
        if (mode === 'tracks' && picking && current.picking) {
          const ctx = document.createElement('canvas').getContext('2d')
          if (ctx) {
            const targets:Point[] = []
            createFluxPainter(ctx)({ ...frame, ratio:1 / frame.w }, (id, x, y) => {
              targets.push({ id, x:x / w, y:y / h })
            })
            setPoints(targets)
          }
        }
        host.dataset.rendered = mode
        host.dataset.position = String(stage)
        setStatus('ready')
      } catch {
        if (!disposed) setStatus('error')
      } finally {
        busy = false
        if (!disposed && version !== revision) schedule()
      }
    }
    function schedule() {
      revision++
      if (!busy && !pending) pending = requestAnimationFrame(render)
    }
    invalidate.current = next => { current = next; schedule() }
    const resize = new ResizeObserver(schedule)
    resize.observe(host)
    return () => {
      disposed = true
      resize.disconnect()
      cancelAnimationFrame(pending)
      invalidate.current = null
      renderer.dispose()
    }
  }, [])
  useLayoutEffect(() => {
    invalidate.current?.({ view, mode, stage, particle, picking })
  }, [view, mode, stage, particle, picking])

  // Export the actual front buffers. This preserves the current phase, selected
  // particle and exact division, even when playback has another frame queued.
  async function capture(split: number) {
    const a = before.current, b = after.current
    if (!a || !b || !shown.current) return null
    const image = document.createElement('canvas')
    image.width = b.width
    image.height = b.height
    const ctx = image.getContext('2d', { alpha:false })
    if (!ctx) return null
    ctx.drawImage(b, 0, 0)
    if (split > 0 && region.current?.dataset.rendered !== 'process') {
      const w = Math.round(image.width * split / 100)
      if (w) ctx.drawImage(a, 0, 0, w, a.height, 0, 0, w, b.height)
    }
    return new Promise<Blob | null>(resolve => image.toBlob(resolve, 'image/png'))
  }
  return { region, before, after, status, points, capture }
}
