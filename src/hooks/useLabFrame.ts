import { useLayoutEffect, useRef, useState } from 'react'
import { createFluxSurface } from '../lib/fluxSurface'
import type { FluxFrame } from '../lib/fluxPainter'
import type { FlowView } from '../lib/galleryLinks'

export type Mode = 'depth' | 'mesh' | 'tracks' | 'tone'

export function useLabFrame(view: FlowView, mode: Mode) {
  const region = useRef<HTMLDivElement>(null)
  const before = useRef<HTMLCanvasElement>(null)
  const after = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState<'drawing' | 'ready' | 'error'>('drawing')
  const invalidate = useRef<((view: FlowView, mode: Mode) => void) | null>(null)
  useLayoutEffect(() => {
    const host = region.current!
    const left = before.current!
    const right = after.current!
    const cache = document.createElement('canvas')
    const staging = document.createElement('canvas')
    const renderer = createFluxSurface(staging)
    let current: FlowView, pass: Mode
    let busy = false, disposed = false, pending = 0, revision = 0

    // Keep both sides on the same frame. Finish one pair even during a continuous slider drag, then skip to the latest value.
    // Moving the divider clips the painted canvases and never enters this loop.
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
      const version = revision, drawing = pass
      const modeChanged = () => drawing !== pass
      const frame: FluxFrame = {
        w, h, ratio:Math.min(window.devicePixelRatio || 1, 2.25, Math.sqrt(2_400_000 / (w * h))),
        shape:current.shape, strength:current.strength, palette:current.palette, ...current.moment,
      }
      try {
        const study: FluxFrame = pass === 'tone'
          ? { ...frame, palette:frame.palette === 'ion' ? 'solar' : 'ion' }
          : { ...frame, study:pass === 'depth' ? 'flat' : pass }
        await renderer.draw(study)
        if (disposed || modeChanged()) return
        copy(cache, staging)
        await renderer.draw(frame)
        if (disposed || modeChanged()) return
        copy(left, cache)
        copy(right, staging)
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
    invalidate.current = (next, mode) => { current = next; pass = mode; schedule() }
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
  useLayoutEffect(() => { invalidate.current?.(view, mode) }, [view, mode])
  return { region, before, after, status }
}
