import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { observeArtworkExposure } from '../lib/artworkExposure'
import type { FluxFrame } from '../lib/fluxPainter'
import { createFluxSurface, exportFluxFrame } from '../lib/fluxSurface'
import './FluxField.css'

import type { Palette } from '../hooks/usePalette'
import type { FlowShape, Moment } from '../lib/galleryLinks'
interface FluxProps {
  running: boolean
  strength: number
  shape?: FlowShape
  palette: Palette
  resetKey: number
  moment: RefObject<Moment>
  renderStill: RefObject<(() => Promise<Blob | null>) | null>
  onTime?: (time: number) => void
  onReady?: () => void
  onFallback?: () => void
  className?: string
  interactive?: boolean
}

const clip = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))

function createField(canvas: HTMLCanvasElement, initial: FluxProps) {
  const surface = createFluxSurface(canvas)
  let connecting = !!surface.connected
  let options = initial
  let w = 1, h = 1, ratio = 1
  let drawing = false
  let revision = 0
  let frame = 0,
    last = 0,
    lastPaint = -Infinity,
    dirty = true,
    scrolling = false,
    elapsed = 0,
    visible = false,
    nearby = false,
    inFrame = false,
    exposed = true,
    disposed = false
  let vortexX = 0.5,
    vortexY = 0.5,
    impulse = 0,
    direction = 1
  let pointer: number | null = null
  let pointerStartY = 0,
    pointerStartX = 0,
    moved = false
  function restore(moment: Moment) {
    if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
    revision++
    pointer = null
    pointerStartX = pointerStartY = 0
    moved = false
    vortexX = moment.x
    vortexY = moment.y
    direction = moment.spin < 0 ? -1 : 1
    impulse = Math.abs(moment.spin)
    elapsed = moment.time
    last = 0
  }
  restore(initial.moment.current)

  function resize() {
    const bounds = canvas.getBoundingClientRect()
    if (bounds.width < 2 || bounds.height < 2) return
    const density = Math.min(window.devicePixelRatio || 1, 1.65, Math.sqrt(1450000 / (bounds.width * bounds.height)))
    if (bounds.width === w && bounds.height === h && density === ratio) return
    w = bounds.width
    h = bounds.height
    ratio = density
    delete canvas.dataset.painted
    invalidate()
  }
  function view(): FluxFrame {
    return {
      w, h, ratio, palette:options.palette, strength:options.strength, shape:options.shape,
      time:elapsed, x:vortexX, y:vortexY, spin:direction * impulse,
    }
  }
  function canPaint() {
    // A direct project link puts the gallery just above the viewport. Prepare
    // its first still at rest so the first scroll doesn't also start Canvas.
    const firstStill = nearby && !scrolling && lastPaint === -Infinity
    return !connecting && !disposed && w > 1 && h > 1 && exposed && !document.hidden && (visible || firstStill)
  }
  async function tick(now: number) {
    frame = 0
    if (!canPaint()) {
      last = 0
      return
    }
    const animate = options.running && inFrame && !scrolling
    // A paused drag still needs a budget. Only paint the latest input, and
    // never use the simulation clock to decide when a still can be redrawn.
    const interval = dirty || (pointer !== null && moved) ? 1000 / 60 : 1000 / 30
    if (now - lastPaint < interval - 1) {
      frame = requestAnimationFrame(tick)
      return
    }
    lastPaint = now
    dirty = false
    const dt = animate && last ? Math.min((now - last) / 1000, 0.075) : 0
    last = animate ? now : 0
    elapsed += dt * (.21 + options.strength * .13) / .288
    if (pointer === null && dt) impulse = Math.max(0, impulse - dt * 0.43)
    // A busy renderer consumes the most recent pointer or timeline value
    // when this frame finishes. Never let gestures queue a series of draws.
    const current = revision
    const snapshot = view()
    drawing = true
    try {
      await surface.draw(snapshot)
    } catch {
      if (!disposed) {
        surface.dispose()
        options.onFallback?.()
        canvas.dataset.fallback = 'true'
        canvas.tabIndex = -1
        canvas.setAttribute('aria-label', 'Vector Bloom，流场作品静帧。')
      }
      return
    }
    drawing = false
    if (disposed) return
    if (current === revision) {
      if (!canvas.dataset.painted) {
        canvas.dataset.painted = 'true'
        options.onReady?.()
      }
      const { time, x, y, spin } = snapshot
      options.moment.current = { time, x, y, spin }
      options.onTime?.(time)
    }
    if (dirty || (options.running && inFrame && !scrolling)) schedule()
  }
  function schedule() {
    if (!drawing && !frame && canPaint()) frame = requestAnimationFrame(tick)
  }
  function invalidate() {
    dirty = true
    schedule()
  }
  function activity() {
    // Keep the last image during a scroll. A newly visible or resized canvas
    // can still paint once, even if the visitor hasn't stopped scrolling yet.
    if (!canPaint() || (!dirty && (!options.running || scrolling || !inFrame))) {
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      last = 0
    } else schedule()
  }
  function pointerDown(e: PointerEvent) {
    if (options.interactive === false || !e.isPrimary || e.button !== 0) return
    pointer = e.pointerId
    pointerStartX = e.clientX
    pointerStartY = e.clientY
    moved = false
    canvas.setPointerCapture(e.pointerId)
    // A finger landing on the artwork may just be starting a vertical scroll.
    if (e.pointerType !== 'touch') pointerMove(e)
  }
  function pointerMove(e: PointerEvent) {
    if (pointer !== e.pointerId) return
    const dx = e.clientX - pointerStartX,
      dy = e.clientY - pointerStartY
    if (e.pointerType === 'touch' && !moved && e.type !== 'pointerup' &&
      (Math.abs(dx) < 5 || Math.abs(dy) >= Math.abs(dx))) return
    if (!moved && Math.abs(dx) + Math.abs(dy) > 4) {
      direction = dx + 0.38 * dy >= 0 ? 1 : -1
      moved = true
    }
    if (!moved) direction = 1
    const b = canvas.getBoundingClientRect()
    vortexX = clip((e.clientX - b.left) / w, 0, 1)
    vortexY = clip((e.clientY - b.top) / h, 0, 1)
    impulse = clip(0.68 + (Math.hypot(dx, dy) / Math.max(w, h)) * 2, 0.68, 1.47)
    invalidate()
  }
  function pointerUp(e: PointerEvent) {
    if (pointer === e.pointerId) {
      if (e.type === 'pointerup' && e.pointerType === 'touch' && !moved &&
        Math.hypot(e.clientX - pointerStartX, e.clientY - pointerStartY) < 8) pointerMove(e)
      pointer = null
    }
  }
  function key(e: KeyboardEvent) {
    if (
      options.interactive === false ||
      !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
    )
      return
    e.preventDefault()
    if (e.key === 'ArrowLeft') vortexX = clip(vortexX - 0.1, 0.12, 0.88)
    if (e.key === 'ArrowRight') vortexX = clip(vortexX + 0.1, 0.12, 0.88)
    if (e.key === 'ArrowUp') vortexY = clip(vortexY - 0.1, 0.12, 0.88)
    if (e.key === 'ArrowDown') vortexY = clip(vortexY + 0.1, 0.12, 0.88)
    direction = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1
    impulse = 0.96
    invalidate()
  }
  // Render at export resolution with the same world coordinates. The live
  // buffer stays untouched and the offscreen buffer is only held during export.
  function renderStill() {
    const density = Math.min(2560 / Math.max(w, h), Math.sqrt(4800000 / (w * h)))
    return exportFluxFrame({ ...view(), ...options.moment.current, ratio:density })
  }
  initial.renderStill.current = renderStill
  const threshold = 0.55
  // Recheck exposure when the worker actually arrives. A queued first
  // draw would otherwise stall the foreground 3D view on a slow network.
  void surface.connected?.then(() => {
    connecting = false
    if (!disposed) activity()
  })
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    const { top, bottom } = entry.boundingClientRect
    nearby = bottom > -360 && top < window.innerHeight + 360
    inFrame = entry.intersectionRatio >= threshold
    activity()
  }, { threshold: [0, threshold] })
  const sizeObserver = new ResizeObserver(resize)
  const stopExposure = observeArtworkExposure(canvas, (value, moving) => {
    exposed = value
    scrolling = moving
    activity()
  })
  observer.observe(canvas)
  sizeObserver.observe(canvas)
  canvas.addEventListener('pointerdown', pointerDown)
  canvas.addEventListener('pointermove', pointerMove)
  canvas.addEventListener('pointerup', pointerUp)
  canvas.addEventListener('pointercancel', pointerUp)
  canvas.addEventListener('lostpointercapture', pointerUp)
  canvas.addEventListener('keydown', key)
  resize()
  return {
    update(next: FluxProps) {
      // Toolbar state (e.g. opening the mobile panel) must not repaint a still.
      const redraw = next.resetKey !== options.resetKey || next.running !== options.running ||
        next.strength !== options.strength || next.shape !== options.shape || next.palette !== options.palette ||
        Boolean(next.onTime) !== Boolean(options.onTime)
      if (next.resetKey !== options.resetKey) restore(next.moment.current)
      if (next.running !== options.running) last = 0
      options = next
      if (redraw) invalidate()
    },
    dispose() {
      disposed = true
      surface.dispose()
      initial.renderStill.current = null
      cancelAnimationFrame(frame)
      sizeObserver.disconnect()
      observer.disconnect()
      stopExposure()
      canvas.removeEventListener('pointerdown', pointerDown)
      canvas.removeEventListener('pointermove', pointerMove)
      canvas.removeEventListener('pointerup', pointerUp)
      canvas.removeEventListener('pointercancel', pointerUp)
      canvas.removeEventListener('lostpointercapture', pointerUp)
      canvas.removeEventListener('keydown', key)
    },
  }
}

export default function FluxField(props: FluxProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const initial = useRef(props)
  const field = useRef<ReturnType<typeof createField>>(undefined)
  const { className, interactive = true } = props
  useEffect(() => {
    if (!canvas.current) return
    field.current = createField(canvas.current, initial.current)
    return () => {
      field.current?.dispose()
      field.current = undefined
    }
  }, [])
  useLayoutEffect(() => {
    field.current?.update(props)
  }, [props])
  return (
    <canvas
      ref={canvas}
      className={['flux-field', className].filter(Boolean).join(' ')}
      role="img"
      tabIndex={interactive ? 0 : undefined}
      data-interactive={interactive}
      data-palette={props.palette}
      aria-label={
        interactive
          ? 'Vector Bloom 实时流场，拖动或使用方向键改变局部涡旋。'
          : 'Vector Bloom，丝状流线和粒子构成的光场。'
      }
    />
  )
}
