import { OrthographicCamera, Quaternion, Vector3 } from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Palette } from '../hooks/usePalette'
import type { PhaseAngle, Sculpture } from '../data/exhibits'
import type { StudioSurface } from './phaseSurface'

// Orthographic framing from the studio plates, in glTF coordinates.
const cameras = {
  front: {
    target: [0.186852, 0.302862, 0.003292],
    direction: [0.062573, 0.505799, 0.860379],
    roll: -0.13,
    width: 5.743704,
  },
  side: {
    target: [0.200492, 0.042413, -0.294062],
    direction: [-0.707695, 0.544381, 0.450352],
    roll: 0.16,
    width: 6.337873,
  },
} as const
const plateAspect = 1320 / 1020

// Load DOM rendering only from the camera module, so its shared Three.js
// math stays in the same lazy chunk as the controls.
const localModules = {
  renderer: () => import('./phaseRenderer'),
  parsers: () => import('./phaseLoaders'),
}

export interface PhaseOptions {
  work: Sculpture
  display: StudioSurface
  inputTarget?: HTMLElement
  onReady?: () => void
  onContextLost?: () => void
  onInteract?: () => void
  active?: boolean
  motion?: boolean
}

function studioPose(angle: PhaseAngle, iris: boolean) {
  const pose = iris ? {
    direction: angle === 'front' ? [0, 0, 1] : [-.84, .28, .55],
    target: [0, 0, 0], roll: 0, width: angle === 'front' ? 5.85 : 6.82,
  } : cameras[angle]
  const direction = new Vector3().fromArray(pose.direction).normalize()
  const view = new OrthographicCamera()
  view.position.copy(direction)
  view.up.applyAxisAngle(direction, pose.roll)
  view.lookAt(0, 0, 0)
  return {
    focus: new Vector3().fromArray(pose.target),
    rotation: view.quaternion.clone(),
    width: Number(pose.width),
  }
}

function mountStudio(
  host: HTMLElement,
  signal: AbortSignal,
  initialPalette: Palette,
  initialAngle: PhaseAngle,
  preview: boolean,
  options: PhaseOptions,
) {
  const { work, display } = options
  const iris = work === 'iris'
  display.connect(fallback, schedule, localModules)
  let palette = initialPalette
  let aperture = 0
  let ready = false
  let drawing = false
  let changed = false
  let hover = false
  let aimPending = false
  let hitX = 0, hitY = 0, lastAim = -Infinity

  function attach(canvas: HTMLCanvasElement) {
    canvas.style.display = 'block'
    canvas.style.width = canvas.style.height = '100%'
    canvas.style.pointerEvents = preview ? 'none' : 'auto'
    if (preview) {
      canvas.setAttribute('aria-hidden', 'true')
      canvas.removeAttribute('role')
      canvas.removeAttribute('aria-label')
    } else {
      canvas.removeAttribute('aria-hidden')
      canvas.setAttribute('role', 'img')
      canvas.setAttribute('aria-label', '三维雕塑，拖动旋转，滚轮或双指缩放')
    }
    host.appendChild(canvas)
  }

  let angle = initialAngle
  const poses = { front: studioPose('front', iris), side: studioPose('side', iris) }
  const focus = poses[angle].focus.clone()
  const rotation = new Quaternion().copy(poses[angle].rotation)
  let frameWidth = poses[angle].width
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 80)
  let controls: OrbitControls | undefined
  let aspect = 1
  function setCamera() {
    camera.position.set(0, 0, 15).applyQuaternion(rotation).add(focus)
    camera.quaternion.copy(rotation)
    camera.up.set(0, 1, 0).applyQuaternion(rotation)
    const frameHeight = Math.max(frameWidth / plateAspect, frameWidth / aspect)
    camera.top = frameHeight / 2
    camera.bottom = -camera.top
    camera.right = camera.top * aspect
    camera.left = -camera.right
    camera.updateProjectionMatrix()
  }
  setCamera()
  if (!preview) {
    controls = new OrbitControls(camera, host)
    controls.enabled = false
    controls.enablePan = false
    controls.autoRotateSpeed = 1.3
    controls.minZoom = 0.55
    controls.maxZoom = 3
    controls.target.copy(focus)
    controls.update()
  }

  const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  let explicitMotion = options.motion
  let running = options.motion ?? (preview && !preference.matches)
  let active = options.active ?? true
  let disposed = false
  let transitioning = false
  let visible = false
  let frame = 0,
    last = 0,
    lastPaint = -Infinity,
    interactiveUntil = 0,
    phase = 0
  let targetX = 0,
    targetY = 0,
    lightX = 0,
    lightY = 0
  let width = 0,
    height = 0
  let resizeNeeded = true
  const input = options.inputTarget ?? host

  function schedule() {
    if (disposed || !visible || !active || document.hidden) return
    if (drawing) { changed = true; return }
    if (!frame) frame = requestAnimationFrame(tick)
  }
  function syncActivity() {
    if (!visible || !active || document.hidden) {
      cancelAnimationFrame(frame)
      frame = last = 0
    } else schedule()
  }
  function settlePose() {
    const pose = poses[angle]
    rotation.copy(pose.rotation)
    focus.copy(pose.focus)
    frameWidth = pose.width
    camera.zoom = 1
    setCamera()
    transitioning = false
    if (controls) {
      controls.target.copy(focus)
      controls.update()
    }
  }

  function updateSize() {
    const w = host.clientWidth, h = host.clientHeight
    if (!w || !h) return false
    aspect = w / h
    const cap = preview ? 1.75 : 2
    const pixels = preview ? 850_000 : 1_600_000
    const dpr = Math.min(Math.max(iris ? 1.4 : 1, window.devicePixelRatio || 1), cap, Math.sqrt(pixels / (w * h)))
    width = Math.floor(w * dpr)
    height = Math.floor(h * dpr)
    const frameHeight = Math.max(frameWidth / plateAspect, frameWidth / aspect)
    camera.top = frameHeight / 2
    camera.bottom = -camera.top
    camera.right = camera.top * aspect
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    resizeNeeded = false
    return true
  }

  async function tick(now: number) {
    frame = 0
    if (disposed || !visible || !active || document.hidden) return
    // Follow direct manipulation more closely than the quiet idle rotation.
    const interval = transitioning || now < interactiveUntil ? 1000 / 60 : 1000 / 30
    if (now - lastPaint < interval - 1) {
      schedule()
      return
    }
    if (resizeNeeded && !updateSize()) return
    const dt = last ? Math.min(0.08, (now - last) / 1000) : 0
    const ease = 1 - Math.exp(-8.5 * (dt || 1 / 30))
    last = now
    lastPaint = now
    // OrbitControls.update can emit a synchronous change. Mark this frame
    // busy first so it cannot schedule another draw behind a slow worker.
    drawing = true
    if (running && controls) controls.update(dt)
    else if (running) phase += dt * 0.36
    if (transitioning) {
      const dest = poses[angle]
      rotation.slerp(dest.rotation, ease)
      focus.lerp(dest.focus, ease)
      frameWidth += (dest.width - frameWidth) * ease
      camera.zoom += (1 - camera.zoom) * ease
      if (rotation.angleTo(dest.rotation) < 0.0015 && Math.abs(camera.zoom - 1) < 0.002) settlePose()
      else {
        setCamera()
        controls?.target.copy(focus)
      }
    }
    lightX += (targetX - lightX) * ease
    lightY += (targetY - lightY) * ease
    const lightingMoves = Math.abs(targetX - lightX) + Math.abs(targetY - lightY) > 0.0009
    if (!lightingMoves) {
      lightX = targetX
      lightY = targetY
    }
    const aim = !iris && (aimPending || (hover && (running || transitioning))) && now - lastAim > 74
    if (aim) lastAim = now
    if (aim || iris) aimPending = false
    let glintMoves = false
    changed = false
    try {
      glintMoves = await display.draw({
        work, palette, preview, width, height, aspect, halfHeight:camera.top,
        position:camera.position.toArray(), rotation:camera.quaternion.toArray(), zoom:camera.zoom,
        phase, aperture, lightX, lightY, hitX, hitY, hover, aim, ease,
      }, signal)
    } catch {
      fallback()
      return
    } finally {
      drawing = false
    }
    if (disposed || !visible || !active || document.hidden) return
    if (display.canvas.parentElement !== host) attach(display.canvas)
    if (!ready) {
      ready = true
      if (controls) controls.enabled = true
      options.onReady?.()
    }
    if (changed || running || transitioning || lightingMoves || glintMoves || aimPending) schedule()
    else last = 0
  }

  function onMove(event: PointerEvent) {
    if (event.pointerType === 'touch' || !event.isPrimary || !active) return
    const box = input.getBoundingClientRect()
    if (!box.width || !box.height) return
    targetX = Math.max(-1, Math.min(1, (2 * (event.clientX - box.left)) / box.width - 1))
    targetY = Math.max(-1, Math.min(1, (2 * (event.clientY - box.top)) / box.height - 1))
    const art = host.getBoundingClientRect()
    hitX = (2 * (event.clientX - art.left)) / art.width - 1
    hitY = 1 - (2 * (event.clientY - art.top)) / art.height
    hover = aimPending = true
    interactiveUntil = performance.now() + 240
    schedule()
  }
  function recenterLight() {
    hover = aimPending = false
    targetX = targetY = 0
    schedule()
  }
  function onPreference() {
    if (explicitMotion === undefined) running = preview && !preference.matches
    schedule()
  }
  function orbitChanged() {
    aimPending = hover
    if (!running) interactiveUntil = performance.now() + 240
    schedule()
  }
  function takeControl() {
    if (!controls) return
    controls.autoRotate = running = transitioning = false
    options.onInteract?.()
  }
  // A sliver of the preview can sit behind the sticky header even after
  // navigating to the gallery. Stop rendering before it leaves the screen.
  const threshold = preview ? 0.4 : 0
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= threshold
    syncActivity()
  }, { threshold })
  const resize = new ResizeObserver(() => {
    resizeNeeded = true
    schedule()
  })

  function dispose() {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(frame)
    visibility.disconnect()
    resize.disconnect()
    preference.removeEventListener('change', onPreference)
    if (!preview) document.removeEventListener('visibilitychange', syncActivity)
    input.removeEventListener('pointermove', onMove)
    input.removeEventListener('pointerleave', recenterLight)
    window.removeEventListener('blur', recenterLight)
    signal.removeEventListener('abort', dispose)
    controls?.removeEventListener('change', orbitChanged)
    controls?.removeEventListener('start', takeControl)
    controls?.dispose()
    if (display.canvas.parentElement === host) display.canvas.remove()
    display.release()
  }

  function fallback() {
    if (disposed) return
    dispose()
    options.onContextLost?.()
  }

  try {
    visibility.observe(host)
    resize.observe(host)
    preference.addEventListener('change', onPreference)
    if (!preview) document.addEventListener('visibilitychange', syncActivity)
    input.addEventListener('pointermove', onMove, { passive: true })
    input.addEventListener('pointerleave', recenterLight)
    window.addEventListener('blur', recenterLight)
    controls?.addEventListener('change', orbitChanged)
    controls?.addEventListener('start', takeControl)
    signal.addEventListener('abort', dispose, { once: true })
    // The observers provide the initial size and visibility. Leave the
    // already drawn poster in place until the first frame is available.
  } catch (error) {
    dispose()
    throw error
  }

  return {
    setPalette(next: Palette) {
      if (disposed || next === palette) return
      palette = next
      schedule()
    },
    setAperture(value: number) {
      if (!iris || disposed) return
      aperture = (value - 50) / 100
      schedule()
    },
    setAngle(next: PhaseAngle) {
      if (disposed || (preview && next === angle)) return
      if (controls) {
        controls.autoRotate = running = false
        rotation.copy(camera.quaternion)
      }
      angle = next
      aimPending = hover
      if (!preference.matches || (preview && explicitMotion === true)) transitioning = true
      else settlePose()
      schedule()
    },
    setMotion(enabled: boolean) {
      explicitMotion = running = enabled
      if (controls) {
        transitioning = false
        controls.autoRotate = enabled
      }
      schedule()
    },
    setActive(enabled: boolean) {
      active = enabled
      if (controls) controls.enabled = enabled && ready
      if (!enabled) recenterLight()
      syncActivity()
    },
    turn(step: number) {
      if (disposed || !controls) return
      takeControl()
      const offset = camera.position.clone().sub(controls.target)
      camera.position.copy(
        offset.applyAxisAngle(camera.up, (step * Math.PI) / 8).add(controls.target),
      )
      controls.update()
    },
    dispose,
  }
}

export function mountPhasePreview(
  host: HTMLElement,
  signal: AbortSignal,
  palette: Palette,
  angle: PhaseAngle,
  options: PhaseOptions,
) {
  return mountStudio(host, signal, palette, angle, true, options)
}

export function mountPhaseViewer(
  host: HTMLElement,
  signal: AbortSignal,
  palette: Palette,
  angle: PhaseAngle,
  options: PhaseOptions,
) {
  return mountStudio(host, signal, palette, angle, false, options)
}
