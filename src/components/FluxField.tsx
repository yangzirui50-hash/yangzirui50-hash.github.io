import { useEffect, useRef } from 'react'
import './FluxField.css'

type Palette = 'ion' | 'solar'
interface FluxProps {
  running: boolean
  strength: number
  palette: Palette
  resetKey: number
  className?: string
  interactive?: boolean
}

const tau = Math.PI * 2
const stops: Record<Palette, string[]> = {
  ion: ['#35efff', '#5a78ff', '#c566ff', '#ff5dc8', '#46dfff'],
  solar: ['#fd5c59', '#ff653e', '#ffa64d', '#ffe883', '#f7b89c'],
}
const clip = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
const fract = (v: number) => v - Math.floor(v)
const hash = (v: number) => fract(Math.sin(v * 71.173 + 0.93) * 43329.15)

function createField(canvas: HTMLCanvasElement, initial: FluxProps) {
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) {
    canvas.dataset.fallback = 'true'
    canvas.tabIndex = -1
    canvas.setAttribute('aria-label', 'Vector Bloom，流场作品静帧。')
    return
  }
  const ctx: CanvasRenderingContext2D = context
  let options = initial
  let w = 1,
    h = 1,
    scale = 1,
    ratio = 1,
    lanes = 100,
    steps = 128
  let positions = new Float32Array(0)
  let gradient: CanvasGradient
  let background: CanvasGradient
  let frame = 0,
    last = 0,
    elapsed = 0,
    visible = false,
    disposed = false
  let vortexX = 0.5,
    vortexY = 0.5,
    impulse = 0,
    direction = 1
  let pointer: number | null = null
  let pointerStartY = 0,
    pointerStartX = 0,
    moved = false
  const particles = Array.from({ length: 430 }, (_, i) => ({
    angle: hash(i + 2),
    lane: hash(i + 310),
    weight: hash(i + 735),
  }))
  function reset() {
    if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
    pointer = null
    pointerStartX = 0
    pointerStartY = 0
    moved = false
    direction = 1
    vortexX = 0.5
    vortexY = 0.5
    elapsed = 0
    impulse = 0
    last = 0
    particles.forEach((p, i) => {
      p.angle = hash(i + 2)
      p.lane = hash(i + 310)
    })
  }
  function paintSetup() {
    gradient = ctx.createLinearGradient(w * 0.08, h * 0.68, w * 0.93, h * 0.34)
    stops[options.palette].forEach((color, i) => gradient.addColorStop(i / 4, color))
    background = ctx.createRadialGradient(
      w * 0.49,
      h * 0.53,
      0,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.62,
    )
    background.addColorStop(0, options.palette === 'ion' ? '#201424' : '#281817')
    background.addColorStop(0.58, options.palette === 'ion' ? '#12121e' : '#181316')
    background.addColorStop(1, '#0c0c14')
  }
  function resize() {
    const bounds = canvas.getBoundingClientRect()
    if (bounds.width < 2 || bounds.height < 2) return
    w = bounds.width
    h = bounds.height
    ratio = Math.min(window.devicePixelRatio || 1, 1.65, Math.sqrt(1450000 / (w * h)))
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    lanes = w < 480 ? 88 : 140
    steps = w < 480 ? 98 : 152
    positions = new Float32Array(lanes * steps * 2)
    paintSetup()
    invalidate()
  }

  function geometry(strength: number) {
    const phase = elapsed * (0.21 + strength * 0.13)
    // Each streamline follows the same folded annulus. Changing the phase
    // changes its torsion, while the actual particles advect across this frame.
    const rotation = -0.24 + 0.06 * Math.sin(phase * 0.72)
    const cr = Math.cos(rotation),
      sr = Math.sin(rotation)
    const aspectStretch = clip((w / h) * 0.82, 1, 1.36)
    let xmin = Infinity,
      xmax = -Infinity,
      ymin = Infinity,
      ymax = -Infinity
    for (let j = 0; j < steps; j++) {
      const t = (tau * j) / steps
      const c = Math.cos(t),
        s = Math.sin(t)
      const curl =
        2.03 * Math.sin(t - 0.58) +
        1.12 * Math.sin(2 * t + phase * 0.6) +
        0.63 +
        0.42 * Math.sin(phase)
      const ca = Math.cos(curl),
        sa = Math.sin(curl)
      const radius = 0.94 + 0.14 * Math.cos(2 * t - 0.7) + 0.1 * Math.sin(3 * t + 0.52 * phase)
      const cx = radius * c + 0.164 * Math.cos(2 * t + 0.63)
      const cy =
        0.57 * radius * s + 0.235 * Math.sin(2 * t - 0.51) + 0.1 * Math.sin(3 * t + 0.29 * phase)
      const cz = 0.31 * c + 0.17 * Math.cos(2 * t + 0.54)
      const spread = (0.4 + 0.15 * Math.sin(2 * t + 0.82)) * (0.84 + 0.38 * strength)
      for (let i = 0; i < lanes; i++) {
        const u = (2 * i) / (lanes - 1) - 1
        const r = u * spread
        const bend = Math.sin(Math.PI * u) * 0.057 * Math.sin(2 * t + 0.59 * phase)
        const flutter = 0.018 * Math.sin(5.5 * u + 3 * t + phase) * (1 - u * u)
        const x = cx + r * (ca * c - 0.39 * sa * s) + flutter * c
        const y = cy + r * (ca * s + 0.92 * sa) + bend + flutter * s
        const z = cz + r * (0.72 * sa - 0.38 * ca * s)
        const perspective = 1 / (1 - 0.18 * z)
        const px = (x * cr + y * sr) * perspective * aspectStretch,
          py = -(y * cr - x * sr) * perspective
        xmin = Math.min(px, xmin)
        xmax = Math.max(px, xmax)
        ymin = Math.min(py, ymin)
        ymax = Math.max(py, ymax)
        const k = (i * steps + j) * 2
        positions[k] = px
        positions[k + 1] = py
      }
    }
    scale = Math.min((w * 0.91) / (xmax - xmin), (h * 0.85) / (ymax - ymin))
    const ox = w * 0.5 - (xmin + xmax) * 0.5 * scale,
      oy = h * 0.5 - (ymin + ymax) * 0.5 * scale
    const whirl = (impulse * direction * strength) / 0.65
    for (let k = 0; k < positions.length; k += 2) {
      let px = positions[k] * scale + ox,
        py = positions[k + 1] * scale + oy
      if (whirl !== 0) {
        const dx = (px - w * vortexX) / scale,
          dy = (py - h * vortexY) / scale
        const angle = Math.exp(-4.8 * (dx * dx + dy * dy)) * whirl
        const a = Math.sin(angle),
          b = Math.cos(angle)
        px += ((b - 1) * dx - a * dy) * scale
        py += (a * dx + (b - 1) * dy) * scale
      }
      positions[k] = px
      positions[k + 1] = py
    }
  }
  function draw(dt: number) {
    if (!positions.length) return
    const strength = clip(options.strength > 1 ? options.strength / 100 : options.strength, 0, 1)
    geometry(strength)
    const unit = clip(scale / 245, 0.65, 1.4)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    ctx.fillStyle = background
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'lighter'
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.strokeStyle = gradient
    function trace(lane: number) {
      ctx.beginPath()
      const start = 2 * lane * steps
      ctx.moveTo(positions[start], positions[start + 1])
      for (let j = 1; j < steps; j++) {
        const pos = start + 2 * j
        ctx.lineTo(positions[pos], positions[pos + 1])
      }
      ctx.closePath()
      ctx.stroke()
    }
    // A broad, low-exposure pass gives bundles a glow that scales with the art.
    for (let i = 1; i < lanes; i += 7) {
      ctx.lineWidth = 9 * unit
      ctx.globalAlpha = 0.037
      trace(i)
    }
    for (let i = 0; i < lanes; i++) {
      const u = i / (lanes - 1)
      // Unequal filament intensities reveal densification near the folds.
      const ridges = 0.32 + 0.68 * Math.pow(0.5 + 0.5 * Math.cos(u * 22 + 0.6), 1.6)
      const brightness = (0.51 + 0.42 * hash(i + 37)) * ridges
      ctx.globalAlpha = brightness * 0.84
      ctx.lineWidth = (i % 17 === 0 ? 1.4 : 0.78) * unit
      trace(i)
    }
    // Integrate the angular and transverse velocities on the folded ribbon.
    // Multiplying transverse velocity by u(1-u) keeps particles on the surface.
    const n = w < 480 ? 188 : particles.length
    ctx.strokeStyle = gradient
    for (let i = 0; i < n; i++) {
      const p = particles[i],
        a = tau * p.angle,
        u = p.lane
      if (dt) {
        const wavePhase = 2 * a - elapsed * 0.48
        const angularSpeed = 0.027 + 0.042 * p.weight + 0.012 * (1 - 2 * u) * Math.sin(wavePhase)
        const transverseSpeed = -0.089 * u * (1 - u) * Math.cos(wavePhase) * strength
        p.angle = fract(p.angle + dt * angularSpeed * (1 + 0.65 * strength))
        p.lane = clip(u + dt * transverseSpeed, 0, 1)
      }
      const row = Math.min(lanes - 1, Math.round(p.lane * (lanes - 1)))
      const sample = p.angle * steps,
        col = Math.floor(sample),
        blend = sample - col
      const k0 = (row * steps + col) * 2,
        k1 = (row * steps + ((col + 1) % steps)) * 2
      const dx = positions[k1] - positions[k0],
        dy = positions[k1 + 1] - positions[k0 + 1]
      const x = positions[k0] + blend * dx,
        y = positions[k0 + 1] + blend * dy
      const len = 0.25 + 0.5 * p.weight
      ctx.lineWidth = (0.85 + 0.8 * p.weight) * unit
      ctx.globalAlpha = 0.41 + 0.39 * p.weight
      ctx.beginPath()
      ctx.moveTo(x - len * dx, y - len * dy)
      ctx.lineTo(x, y)
      ctx.stroke()
      if (i % 6 === 0) {
        ctx.globalAlpha = 0.7
        ctx.fillStyle = options.palette === 'ion' ? '#d6f6ff' : '#fff4c7'
        ctx.beginPath()
        ctx.arc(x, y, (0.57 + p.weight * 0.52) * unit, 0, tau)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }
  function tick(now: number) {
    frame = 0
    if (disposed || !visible || document.hidden) {
      last = 0
      return
    }
    // Limit the simulation to 30 fps and avoid integrating elapsed background time.
    if (options.running && last && now - last < 31) {
      frame = requestAnimationFrame(tick)
      return
    }
    const dt = options.running && last ? Math.min((now - last) / 1000, 0.075) : 0
    last = options.running ? now : 0
    elapsed += dt
    if (pointer === null && dt) impulse = Math.max(0, impulse - dt * 0.43)
    draw(dt)
    if (options.running) frame = requestAnimationFrame(tick)
  }
  function invalidate() {
    if (!frame && !disposed && visible && !document.hidden) frame = requestAnimationFrame(tick)
  }
  function activity() {
    if (!visible || document.hidden) {
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      last = 0
    } else invalidate()
  }
  function pointerDown(e: PointerEvent) {
    if (options.interactive === false || !e.isPrimary || e.button !== 0) return
    const b = canvas.getBoundingClientRect()
    pointer = e.pointerId
    pointerStartX = e.clientX
    pointerStartY = e.clientY
    moved = false
    vortexX = (e.clientX - b.left) / w
    vortexY = (e.clientY - b.top) / h
    direction = 1
    impulse = 0.68
    canvas.setPointerCapture(e.pointerId)
    invalidate()
  }
  function pointerMove(e: PointerEvent) {
    if (pointer !== e.pointerId) return
    const b = canvas.getBoundingClientRect()
    const dx = e.clientX - pointerStartX,
      dy = e.clientY - pointerStartY
    if (!moved && Math.abs(dx) + Math.abs(dy) > 4) {
      direction = dx + 0.38 * dy >= 0 ? 1 : -1
      moved = true
    }
    vortexX = (e.clientX - b.left) / w
    vortexY = (e.clientY - b.top) / h
    impulse = clip(0.68 + (Math.hypot(dx, dy) / Math.max(w, h)) * 2, 0.68, 1.47)
    invalidate()
  }
  function pointerUp(e: PointerEvent) {
    if (pointer === e.pointerId) {
      pointer = null
      invalidate()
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
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    activity()
  })
  const sizeObserver = new ResizeObserver(resize)
  observer.observe(canvas)
  sizeObserver.observe(canvas)
  document.addEventListener('visibilitychange', activity)
  canvas.addEventListener('pointerdown', pointerDown)
  canvas.addEventListener('pointermove', pointerMove)
  canvas.addEventListener('pointerup', pointerUp)
  canvas.addEventListener('pointercancel', pointerUp)
  canvas.addEventListener('lostpointercapture', pointerUp)
  canvas.addEventListener('keydown', key)
  resize()
  return {
    update(next: FluxProps) {
      if (next.resetKey !== options.resetKey) reset()
      const changedPalette = next.palette !== options.palette
      if (next.running !== options.running) last = 0
      options = next
      if (changedPalette) paintSetup()
      invalidate()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      sizeObserver.disconnect()
      observer.disconnect()
      document.removeEventListener('visibilitychange', activity)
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
  useEffect(() => {
    field.current?.update(props)
  }, [props])
  return (
    <canvas
      ref={canvas}
      className={['flux-field', className].filter(Boolean).join(' ')}
      role="img"
      tabIndex={interactive ? 0 : undefined}
      data-interactive={interactive}
      aria-label={
        interactive
          ? 'Vector Bloom 实时流场，拖动或使用方向键改变局部涡旋。'
          : 'Vector Bloom，丝状流线和粒子构成的光场。'
      }
    />
  )
}
