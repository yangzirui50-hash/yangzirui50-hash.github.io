import type { Palette } from '../hooks/usePalette'
import type { FlowShape, Moment } from './galleryLinks'

export interface FluxFrame extends Moment {
  w: number
  h: number
  ratio: number
  strength: number
  shape?: FlowShape
  // Only the on-demand comparison renderer requests an intermediate drawing pass.
  study?: 'mesh' | 'flat' | 'tracks'
  build?: number // 0 = spine, 1 = surface, 2 = twist, 3 = lighting, 4 = finished
  tracked?: number
  palette: Palette
}

const tau = Math.PI * 2
const stops: Record<Palette, string[]> = {
  ion: ['#3de7ff', '#737fff', '#b970ff', '#fc6ed8', '#8baeff'],
  solar: ['#ff695e', '#ff8051', '#ffae5c', '#ffe48e', '#ffa77c'],
}
const clip = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
function smooth(n: number) {
  const t = clip(n, 0, 1)
  return t * t * (3 - 2 * t)
}
const fract = (v: number) => v - Math.floor(v)
const hash = (v: number) => fract(Math.sin(v * 71.173 + 0.93) * 43329.15)

// The live field, the CPU fallback and the high-resolution PNG all use
// exactly the same depth buffer, sampling, filaments and particle positions.
export function createFluxPainter(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D) {
  let options: FluxFrame
  let w = 1,
    h = 1,
    scale = 1,
    ratio = 1,
    lanes = 100,
    steps = 128
  let positions = new Float32Array(0)
  let depths = new Float32Array(0)
  let frontDepth = new Float32Array(0)
  let laneLight = new Float32Array(0)
  let lightRidge = new Float32Array(0)
  let curves = new Float64Array(0)
  let depthContrast = 0
  let depthWidth = 1,
    depthHeight = 1,
    gridScale = 1
  let gradient: CanvasGradient
  let background: CanvasGradient
  let elapsed = 0, vortexX = 0, vortexY = 0, spin = 0
  const particles = Array.from({ length: 430 }, (_, i) => ({
    angle: hash(i + 2),
    lane: hash(i + 310),
    weight: hash(i + 735),
  }))

  function paintSetup() {
    const halfSpan = Math.min(w * 0.42, h * 0.66)
    gradient = ctx.createLinearGradient(w * 0.5 - halfSpan, h * 0.65, w * 0.5 + halfSpan, h * 0.35)
    stops[options.palette].forEach((color, i) => gradient.addColorStop(i / 4, color))
    background = ctx.createRadialGradient(
      w * 0.49,
      h * 0.53,
      0,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.62,
    )
    background.addColorStop(0, options.palette === 'ion' ? '#1a1026' : '#30160e')
    background.addColorStop(0.56, options.palette === 'ion' ? '#0a0a16' : '#140d10')
    background.addColorStop(1, options.palette === 'ion' ? '#10101f' : '#201112')
  }
  function resize(frame: FluxFrame) {
    w = frame.w
    h = frame.h
    ratio = frame.ratio
    ctx.canvas.width = Math.round(w * ratio)
    ctx.canvas.height = Math.round(h * ratio)
    lanes = w < 480 ? 88 : 140
    steps = w < 480 ? 98 : 152
    positions = new Float32Array(lanes * steps * 2)
    depths = new Float32Array(lanes * steps)
    gridScale = Math.min(0.5, 410 / w)
    depthWidth = Math.ceil(w * gridScale) + 2
    depthHeight = Math.ceil(h * gridScale) + 2
    frontDepth = new Float32Array(depthWidth * depthHeight)
    laneLight = new Float32Array(lanes)
    lightRidge = new Float32Array(lanes)
    curves = new Float64Array(lanes * 3)
    for (let i = 0; i < lanes; i++) {
      const u = i / (lanes - 1)
      const wave = 0.5 + 0.5 * Math.cos(u * 22 + 0.6)
      laneLight[i] = (0.62 + 0.38 * hash(i + 37)) * (0.39 + 0.61 * wave * wave)
      // These two continuous strands identify the same folds all the way around the loop.
      const ridgeDistance = Math.min(Math.abs(u - 0.16), Math.abs(u - 0.84))
      lightRidge[i] = Math.exp(-(ridgeDistance * ridgeDistance) / 0.00013)
      // Split sin(lane + phase) into two products. The lane terms do not
      // change between frames, even for a high-strength vortex.
      const v = 2 * u - 1
      curves[i * 3] = 0.057 * Math.sin(Math.PI * v)
      curves[i * 3 + 1] = 0.018 * (1 - v * v) * Math.sin(5.5 * v)
      curves[i * 3 + 2] = 0.018 * (1 - v * v) * Math.cos(5.5 * v)
    }
  }

  function geometry(strength: number) {
    const phase = elapsed * .288
    const stage = options.build ?? 4
    const opening = smooth(stage)
    const twist = smooth(stage - 1)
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
      let curl =
        2.03 * Math.sin(t - 0.58) +
        1.12 * Math.sin(2 * t + phase * 0.6) +
        0.63 +
        0.42 * Math.sin(phase)
      const radius = 0.94 + 0.14 * Math.cos(2 * t - 0.7) + 0.1 * Math.sin(3 * t + 0.52 * phase)
      let cx = radius * c + 0.164 * Math.cos(2 * t + 0.63)
      let cy =
        0.57 * radius * s + 0.235 * Math.sin(2 * t - 0.51) + 0.1 * Math.sin(3 * t + 0.29 * phase)
      let cz = 0.31 * c + 0.17 * Math.cos(2 * t + 0.54)
      let width = 0.4 + 0.15 * Math.sin(2 * t + 0.82)
      // All three paths are periodic. Use a shared phase, particle population
      // and depth buffer so the same drag works before and after a shape change.
      if (options.shape === 'halo') {
        const lobe = 3 * t - .6 * phase
        cx = c * (.94 + .17 * Math.sin(lobe))
        cy = .62 * s + .21 * Math.cos(lobe)
        cz = .47 * Math.sin(lobe + .68)
        width = .32 + .105 * Math.cos(lobe + 1.1)
        curl = 3 * t + .94 * Math.sin(2 * t + phase) + phase * .38
      } else if (options.shape === 'wings') {
        cx = 1.25 * c + .1 * Math.sin(3 * t + phase)
        cy = .59 * Math.sin(2 * t) + .11 * Math.cos(t - .43 * phase)
        cz = .65 * s
        width = .38 + .18 * Math.cos(2 * t - .35 * Math.sin(phase))
        curl = 2 * t + .87 * Math.sin(2 * t + .41 * phase) - .28 * phase
      }
      // Interpolate the periodic surface basis, not the angular coordinate.
      // This keeps the join closed when a three-turn halo is only half twisted.
      const ca = twist === 1 ? Math.cos(curl) : 1 + (Math.cos(curl) - 1) * twist
      const sa = Math.sin(curl) * twist
      const spread = width * (0.84 + 0.38 * strength) * opening
      const bendWave = Math.sin(2 * t + 0.59 * phase)
      const flutterX = Math.cos(3 * t + phase), flutterY = Math.sin(3 * t + phase)
      for (let i = 0; i < lanes; i++) {
        const u = (2 * i) / (lanes - 1) - 1
        const r = u * spread
        const bend = curves[i * 3] * bendWave * opening
        const flutter = curves[i * 3 + 1] * flutterX + curves[i * 3 + 2] * flutterY
        const x = cx + r * (ca * c - 0.39 * sa * s) + flutter * c * opening
        const y = cy + r * (ca * s + 0.92 * sa) + bend + flutter * s * opening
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
        depths[k / 2] = z
      }
    }
    scale = Math.min((w * 0.91) / (xmax - xmin), (h * 0.85) / (ymax - ymin))
    const ox = w * 0.5 - (xmin + xmax) * 0.5 * scale,
      oy = h * 0.5 - (ymin + ymax) * 0.5 * scale
    const whirl = (spin * strength * twist) / 0.65
    xmin = ymin = Infinity
    xmax = ymax = -Infinity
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
        depths[k / 2] += (0.54 * dx - 0.24 * dy) * a
      }
      positions[k] = px
      positions[k + 1] = py
      xmin = Math.min(xmin, px)
      xmax = Math.max(xmax, px)
      ymin = Math.min(ymin, py)
      ymax = Math.max(ymax, py)
    }
    // Keep the pointer's position stable unless a deformed silhouette reaches the frame.
    const fit = Math.min(1, (w * 0.94) / (xmax - xmin), (h * 0.9) / (ymax - ymin))
    const shiftX = clip(0, w * 0.03 - xmin * fit, w * 0.97 - xmax * fit)
    const shiftY = clip(0, h * 0.05 - ymin * fit, h * 0.95 - ymax * fit)
    if (fit !== 1 || shiftX !== 0 || shiftY !== 0) {
      for (let k = 0; k < positions.length; k += 2) {
        positions[k] = positions[k] * fit + shiftX
        positions[k + 1] = positions[k + 1] * fit + shiftY
      }
    }
  }

  // Rasterize the ribbon into a small depth buffer. Each cell stores the closest
  // surface at that location, including crossings within the same streamline.
  function depthTriangle(a: number, b: number, c: number) {
    const ax = positions[2 * a] * gridScale,
      ay = positions[2 * a + 1] * gridScale
    const bx = positions[2 * b] * gridScale,
      by = positions[2 * b + 1] * gridScale
    const cx = positions[2 * c] * gridScale,
      cy = positions[2 * c + 1] * gridScale
    const abx = bx - ax,
      aby = by - ay,
      acx = cx - ax,
      acy = cy - ay
    const det = abx * acy - acx * aby
    if (Math.abs(det) < 0.0001) return
    const left = Math.ceil(Math.min(ax, bx, cx)),
      right = Math.floor(Math.max(ax, bx, cx))
    const top = Math.ceil(Math.min(ay, by, cy)),
      bottom = Math.floor(Math.max(ay, by, cy))
    const du = acy / det,
      dv = -aby / det
    for (let y = top; y <= bottom; y++) {
      let u = ((left - ax) * acy - (y - ay) * acx) / det
      let v = (abx * (y - ay) - aby * (left - ax)) / det
      let cell = y * depthWidth + left
      for (let x = left; x <= right; x++, cell++, u += du, v += dv) {
        if (u < 0 || v < 0 || u + v > 1) continue
        const z = depths[a] + u * (depths[b] - depths[a]) + v * (depths[c] - depths[a])
        if (z > frontDepth[cell]) frontDepth[cell] = z
      }
    }
  }
  function buildDepthBuffer() {
    frontDepth.fill(-2)
    for (let row = 0; row < lanes - 1; row += 7) {
      const next = Math.min(row + 7, lanes - 1) * steps
      const first = row * steps
      for (let col = 0; col < steps; col++) {
        const end = (col + 1) % steps
        depthTriangle(first + col, first + end, next + col)
        depthTriangle(next + col, first + end, next + end)
      }
    }
  }
  function transmission(x: number, y: number, z: number) {
    const px = x * gridScale,
      py = y * gridScale
    const ix = Math.floor(px),
      iy = Math.floor(py)
    const fx = px - ix,
      fy = py - iy
    const cell = iy * depthWidth + ix
    // Filter visibility after the depth comparison; interpolating depth itself
    // would create false intermediate surfaces along a silhouette.
    const limit = z + 0.045
    const a = clip(1 - (frontDepth[cell] - limit) * 7, 0.14, 1)
    const b = clip(1 - (frontDepth[cell + 1] - limit) * 7, 0.14, 1)
    const c = clip(1 - (frontDepth[cell + depthWidth] - limit) * 7, 0.14, 1)
    const d = clip(1 - (frontDepth[cell + depthWidth + 1] - limit) * 7, 0.14, 1)
    const visible = (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy
    return visible * (1 - depthContrast * (1 - visible) * 0.68)
  }
  // Trace the actual projected surface. The cage, unshaded fibers and final
  // composition share one model, including any twist introduced by the pointer.
  function drawStudy(unit: number, mode: NonNullable<FluxFrame['study']>, light = 1) {
    const paths = new Path2D()
    const edges = new Path2D()
    const stride = mode === 'flat' ? 1 : Math.ceil((lanes - 1) / 12)
    for (let row = 0; ; row = Math.min(row + stride, lanes - 1)) {
      const path = row === 0 || row === lanes - 1 ? edges : paths
      const first = row * steps * 2
      path.moveTo(positions[first], positions[first + 1])
      for (let col = 1; col < steps; col++) {
        const k = first + col * 2
        path.lineTo(positions[k], positions[k + 1])
      }
      path.closePath()
      if (row === lanes - 1) break
    }
    ctx.strokeStyle = gradient
    ctx.globalCompositeOperation = 'lighter'
    ctx.lineWidth = unit * .92
    ctx.globalAlpha = light * (mode === 'flat' ? .29 : mode === 'mesh' ? .61 : .09)
    ctx.stroke(paths)
    ctx.globalAlpha = light * (mode === 'tracks' ? .27 : .95)
    ctx.lineWidth = 1.25 * unit
    ctx.stroke(edges)
    if (mode === 'mesh') {
      const ribs = new Path2D()
      for (let col = 0; col < steps; col += 4) {
        ribs.moveTo(positions[col * 2], positions[col * 2 + 1])
        for (let row = 1; row < lanes; row += 2) {
          const k = (row * steps + col) * 2
          ribs.lineTo(positions[k], positions[k + 1])
        }
      }
      ctx.globalAlpha = .39 * light
      ctx.lineWidth = .83 * unit
      ctx.stroke(ribs)
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
  }
  function drawFilaments(unit: number, ink = gradient, lightness = 1) {
    const depthBands = 5,
      lightBands = 9
    const buckets: (Path2D | undefined)[] = new Array(depthBands * lightBands)
    const glows: (Path2D | undefined)[] = new Array(lightBands)
    const caustics: (Path2D | undefined)[] = new Array(lightBands)
    for (let lane = 0; lane < lanes; lane++) {
      const start = lane * steps
      const neighbor = (lane === lanes - 1 ? lane - 1 : lane + 1) * steps
      const spine = lightRidge[lane]
      const litEdge = lane === 0 || lane === lanes - 1 || spine > 0.76
      let previousBucket = -1,
        previousGlow = -1,
        previousCaustic = -1
      for (let j = 0; j < steps; j++) {
        const a = start + j,
          b = start + ((j + 1) % steps)
        const x = positions[2 * a],
          y = positions[2 * a + 1]
        const endX = positions[2 * b],
          endY = positions[2 * b + 1]
        const dx = endX - x,
          dy = endY - y
        const prev = 2 * (start + ((j + steps - 1) % steps)),
          next = 2 * (start + ((j + 2) % steps))
        // Smooth the path through every sample. The control points follow the
        // neighboring tangents even when a touch gesture produces a tight bend.
        const cp1x = x + (endX - positions[prev]) / 6,
          cp1y = y + (endY - positions[prev + 1]) / 6
        const cp2x = endX - (positions[next] - x) / 6,
          cp2y = endY - (positions[next + 1] - y) / 6
        const curvature =
          Math.abs(cp1x - x - dx / 3) +
          Math.abs(cp1y - y - dy / 3) +
          Math.abs(cp2x - endX + dx / 3) +
          Math.abs(cp2y - endY + dy / 3)
        const nx = positions[2 * (neighbor + j)] - x,
          ny = positions[2 * (neighbor + j) + 1] - y
        // The projected distance between adjacent lines approaches zero when the
        // sheet turns edge-on. Meter exposure there without dropping filaments.
        const pitch = Math.abs(dx * ny - dy * nx) / (Math.sqrt(dx * dx + dy * dy) + 0.01)
        const coverage = clip(pitch / unit, 0, 1.2)
        const z = (depths[a] + depths[b]) * 0.5
        const front = clip(0.52 + z * 0.78, 0, 1)
        const visibility = transmission((x + endX) * 0.5, (y + endY) * 0.5, z)
        const depthLight = 1 + depthContrast * (front - 0.56) * 0.38
        const exposure =
          visibility * depthLight *
          (laneLight[lane] * (0.63 + 0.51 * front) * (0.32 + 0.68 * coverage) +
            0.48 * spine +
            (litEdge ? 0.08 : 0))
        const band = Math.round(clip(exposure, 0, 1) * (lightBands - 1))
        const bucket = Math.round(front * (depthBands - 1)) * lightBands + band
        const path = buckets[bucket] ?? (buckets[bucket] = new Path2D())
        if (previousBucket !== bucket) path.moveTo(x, y)
        if (curvature > 0.44) path.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY)
        else path.lineTo(endX, endY)
        previousBucket = bucket
        if (litEdge) {
          const glowBand = Math.round(visibility * Math.min(1, (0.5 + front * 0.5) * depthLight) * (lightBands - 1))
          const glow = glows[glowBand] ?? (glows[glowBand] = new Path2D())
          if (previousGlow !== glowBand) glow.moveTo(x, y)
          glow.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY)
          previousGlow = glowBand
        }
        if (lane % 6 === 2) {
          // Grazing angles collect light along a narrow caustic. Its envelope
          // follows the folds and the same depth test as the foreground fibers.
          const folded = 1 - Math.min(1, coverage * 1.7)
          const rearShadow = 1 - depthContrast * (1 - front) * 0.54
          const band = Math.round(folded * folded * visibility * rearShadow * (lightBands - 1))
          if (band > 0) {
            const caustic = caustics[band] ?? (caustics[band] = new Path2D())
            if (previousCaustic !== band) caustic.moveTo(x, y)
            caustic.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY)
          }
          previousCaustic = band
        }
      }
    }
    ctx.strokeStyle = ink
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < lightBands; i++) {
      const path = glows[i]
      if (!path) continue
      ctx.globalAlpha = lightness * (0.015 + 0.075 * (i / (lightBands - 1)))
      ctx.lineWidth = unit * 7.5
      ctx.stroke(path)
    }
    for (let i = 1; i < lightBands; i++) {
      const path = caustics[i]
      if (!path) continue
      const intensity = lightness * i / (lightBands - 1)
      ctx.globalAlpha = 0.12 * intensity
      ctx.lineWidth = unit * 6.8
      ctx.stroke(path)
      ctx.globalAlpha = 0.34 * intensity
      ctx.lineWidth = unit * 1.9
      ctx.stroke(path)
    }
    ctx.globalCompositeOperation = 'source-over'
    for (let i = 0; i < buckets.length; i++) {
      const path = buckets[i]
      if (!path) continue
      const light = (i % lightBands) / (lightBands - 1)
      ctx.globalAlpha = lightness * (0.024 + 0.92 * light)
      ctx.lineWidth = (0.72 + 0.42 * light) * unit
      ctx.stroke(path)
    }
    ctx.globalCompositeOperation = 'lighter'
    ctx.strokeStyle = options.palette === 'ion' ? '#c7ceff' : '#fff1b4'
    for (let i = 0; i < lightBands; i++) {
      const path = glows[i]
      if (!path) continue
      ctx.globalAlpha = lightness * (0.08 + 0.55 * (i / (lightBands - 1)) ** 2)
      ctx.lineWidth = 0.7 * unit
      ctx.stroke(path)
    }
  }
  // Draw a travelling point and a short luminous wake along the projected
  // curve itself. The same samples guide the construction and the particle lens.
  function trace(row: number, position: number, unit: number, opacity: number, focus: boolean) {
    const base = row * steps
    const col = Math.floor(position)
    const blend = position - col
    const a = (base + col) * 2, b = (base + (col + 1) % steps) * 2
    const x = positions[a] + blend * (positions[b] - positions[a])
    const y = positions[a + 1] + blend * (positions[b + 1] - positions[a + 1])
    const hot = options.palette === 'ion' ? '#86f9ff' : '#ffcb72'
    const distance = Math.floor(steps * (focus ? .21 : .12))
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    let px = x, py = y
    for (let j = 0; j < distance; j++) {
      const k = (base + (col + steps - j) % steps) * 2
      const fade = 1 - j / distance
      ctx.beginPath()
      ctx.moveTo(px, py)
      px = positions[k]
      py = positions[k + 1]
      ctx.lineTo(px, py)
      ctx.strokeStyle = hot
      ctx.lineWidth = 9 * unit
      ctx.globalAlpha = opacity * fade * .13
      ctx.stroke()
      ctx.lineWidth = (1.2 + 1.9 * fade) * unit
      ctx.globalAlpha = opacity * fade ** 1.5
      ctx.stroke()
    }
    const radius = Math.max(17, 30 * unit)
    const aura = ctx.createRadialGradient(x, y, 0, x, y, radius)
    aura.addColorStop(0, '#ffffff')
    aura.addColorStop(.1, hot)
    aura.addColorStop(.35, hot + '50')
    aura.addColorStop(1, hot + '00')
    ctx.globalAlpha = opacity
    ctx.fillStyle = aura
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    if (focus) {
      ctx.globalCompositeOperation = 'source-over'
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 1.25
      ctx.beginPath()
      ctx.arc(x, y, 11 + 1.7 * Math.sin(elapsed * 4), 0, tau)
      ctx.stroke()
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(x, y, 3, 0, tau)
      ctx.fill()
    }
    ctx.restore()
  }

  function construct(unit: number, stage: number) {
    const light = smooth(stage - 2)
    if (stage < 3) {
      drawStudy(unit, 'mesh', (1 - light) * (.18 + .82 * smooth(stage)))
      // A central spine and two counterbalanced guides open into the mesh.
      const center = Math.floor(lanes / 2)
      const opacity = 1 - smooth((stage - 1) / 2)
      const path = new Path2D()
      for (let j = 0; j < steps; j++) {
        const k = (center * steps + j) * 2
        path.lineTo(positions[k], positions[k + 1])
      }
      path.closePath()
      ctx.save()
      ctx.strokeStyle = gradient
      ctx.globalCompositeOperation = 'lighter'
      for (const [width, alpha] of [[23,.045],[9,.11],[3,.5],[1.25,1]]) {
        ctx.lineWidth = width * unit
        ctx.globalAlpha = alpha * opacity
        ctx.stroke(path)
      }
      ctx.restore()
      for (let i = 0; i < 3; i++) {
        const row = i === 0 ? center : i === 1 ? 0 : lanes - 1
        trace(row, steps * fract(.12 + stage * .86 + i / 3), unit, 1 - light, false)
      }
    }
    if (light > 0) {
      // The uncoloured exposure pass uses the exact same depth buffer.
      // Reintroduce the final pigment one spatial band at a time.
      const ink = ctx.createLinearGradient(w * .5 - Math.min(w * .42, h * .66), h * .65,
        w * .5 + Math.min(w * .42, h * .66), h * .35)
      const silver = ['#7891b3','#f2f3ff','#7195c6','#f7f3ff','#8c91af']
      const color = stops[options.palette]
      for (let i = 0; i < 5; i++) {
        const amount = smooth((stage - 3) * 2 - i / 4)
        const rgb = [1,3,5].map(n => {
          const from = parseInt(silver[i].slice(n, n + 2), 16)
          return Math.round(from + amount * (parseInt(color[i].slice(n, n + 2), 16) - from))
        })
        ink.addColorStop(i / 4, 'rgb(' + rgb.join(',') + ')')
      }
      drawFilaments(unit, ink, light)
    }
  }
  return function paint(frame: FluxFrame, locate?: (id: number, x: number, y: number) => void) {
    const resized = !positions.length || w !== frame.w || h !== frame.h || ratio !== frame.ratio
    const changedPalette = !options || options.palette !== frame.palette
    options = frame
    elapsed = frame.time
    vortexX = frame.x
    vortexY = frame.y
    spin = frame.spin
    if (resized) resize(frame)
    if (resized || changedPalette) paintSetup()
    const strength = clip(options.strength > 1 ? options.strength / 100 : options.strength, 0, 1)
    // As the vortex tightens, suppress backlit spill behind the foremost fold.
    // Keep the default exposure, full-strength deformation and all sample counts.
    const highStrength = clip((strength - 0.68) / 0.32, 0, 1)
    depthContrast = highStrength * highStrength * (3 - 2 * highStrength)
    geometry(strength)
    const stage = options.build ?? 4
    if (!locate && stage > 2) buildDepthBuffer()
    const unit = clip(scale / 245, 0.65, 1.4)
    if (!locate) {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
      ctx.fillStyle = background
      // Cover the outer device pixels even when CSS layout uses fractional sizes.
      ctx.fillRect(0, 0, Math.ceil(w) + 1, Math.ceil(h) + 1)
      // A quiet dust field reveals the negative space between crossings.
      for (let i = 0; i < 156; i++) {
        const p = particles[i]
        const x = w * hash(400 + i) + 6 * Math.sin(elapsed * .12 + i)
        const y = h * hash(1200 + i) + 5 * Math.cos(elapsed * .09 + i * .4)
        ctx.globalAlpha = .09 + p.weight * .28
        ctx.fillStyle = stops[options.palette][i % 5]
        ctx.beginPath()
        ctx.arc(x, y, .36 + .66 * p.weight, 0, tau)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      if (options.study) {
        drawStudy(unit, options.study)
        if (options.study !== 'tracks') return
      } else if (stage < 4) {
        construct(unit, stage)
        if (stage <= 3) return
      } else drawFilaments(unit)
    }
    // Analytic particle paths make a shared moment reproducible regardless
    // of refresh rate or the path taken to arrive at that frame.
    const n = w < 480 ? 188 : particles.length
    const extra = options.tracked !== undefined && options.tracked >= n ? options.tracked : -1
    let pickedRow = -1, pickedSample = 0
    const dust = smooth(stage - 3)
    ctx.strokeStyle = gradient
    for (let k = 0; k < n + (extra >= 0 ? 1 : 0); k++) {
      const i = k < n ? k : extra
      const p = particles[i]
      const seed = tau * p.angle
      const drift = elapsed * (.037 + .058 * p.weight)
      const angle = fract(p.angle + drift + .013 * (Math.sin(seed + elapsed * .47) - Math.sin(seed)))
      const u = p.lane
      const lane = u + .27 * u * (1 - u) * (Math.sin(seed * 2 + elapsed * .36) - Math.sin(seed * 2))
      const row = Math.round(lane * (lanes - 1))
      const sample = angle * steps,
        col = Math.floor(sample),
        blend = sample - col
      const k0 = (row * steps + col) * 2,
        k1 = (row * steps + ((col + 1) % steps)) * 2
      const dx = positions[k1] - positions[k0],
        dy = positions[k1 + 1] - positions[k0 + 1]
      const x = positions[k0] + blend * dx,
        y = positions[k0 + 1] + blend * dy
      if (locate) { locate(i, x, y); continue }
      if (i === options.tracked) { pickedRow = row; pickedSample = sample }
      const z = depths[k0 / 2] + blend * (depths[k1 / 2] - depths[k0 / 2])
      const visibility = transmission(x, y, z) * clip(0.75 + z * 0.65, 0.42, 1)
      if (options.study === 'tracks') {
        // A short arc ending at each particle, following its lane rather
        // than a tangent that would cut across the interior of the folds.
        const length = 2 + Math.round(7 * p.weight)
        ctx.lineWidth = unit * (1 + p.weight)
        let tx = x, ty = y
        for (let j = 0; j < length; j++) {
          const index = 2 * (row * steps + (col + steps - j) % steps)
          ctx.globalAlpha = .8 * visibility * (1 - j / length) ** 2
          ctx.beginPath()
          ctx.moveTo(tx, ty)
          tx = positions[index]
          ty = positions[index + 1]
          ctx.lineTo(tx, ty)
          ctx.stroke()
        }
      }
      const len = 0.25 + 0.5 * p.weight
      ctx.lineWidth = (0.85 + 0.8 * p.weight) * unit
      ctx.globalAlpha = dust * (0.41 + 0.39 * p.weight) * visibility
      ctx.beginPath()
      ctx.moveTo(x - len * dx, y - len * dy)
      ctx.lineTo(x, y)
      ctx.stroke()
      if (i % 6 === 0 || options.study === 'tracks') {
        ctx.globalAlpha = dust * 0.7 * visibility
        ctx.fillStyle = options.palette === 'ion' ? '#d6f6ff' : '#fff4c7'
        ctx.beginPath()
        ctx.arc(x, y, (0.57 + p.weight * 0.52) * unit, 0, tau)
        ctx.fill()
      }
    }
    if (pickedRow >= 0) trace(pickedRow, pickedSample, unit, 1, true)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }
}
