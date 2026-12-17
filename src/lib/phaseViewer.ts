import {
  AgXToneMapping,
  Box3,
  DataTexture,
  EquirectangularReflectionMapping,
  Group,
  LinearFilter,
  LinearSRGBColorSpace,
  Matrix3,
  Mesh,
  OrthographicCamera,
  Quaternion,
  Raycaster,
  RGBAFormat,
  Scene,
  SpotLight,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Palette } from '../hooks/usePalette'
import type { PhaseAngle, Sculpture } from '../data/exhibits'
import { createIris } from './irisForm'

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

export interface PhaseOptions {
  work?: Sculpture
  inputTarget?: HTMLElement
  onContextLost?: () => void
  onInteract?: () => void
  active?: boolean
  motion?: boolean
}

async function loadAsset(path: string, signal: AbortSignal) {
  const response = await fetch(path, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(18_000)]),
  })
  if (!response.ok) throw new Error('三维素材加载失败')
  return response.arrayBuffer()
}

async function studioTexture(lighting: ArrayBuffer) {
  const { HDRLoader } = await import('three/examples/jsm/loaders/HDRLoader.js')
  const hdr = new HDRLoader().parse(lighting)
  const texture = new DataTexture(hdr.data, hdr.width, hdr.height, RGBAFormat, hdr.type)
  texture.colorSpace = LinearSRGBColorSpace
  texture.mapping = EquirectangularReflectionMapping
  texture.minFilter = texture.magFilter = LinearFilter
  texture.flipY = true
  texture.needsUpdate = true
  return texture
}

function releaseModel(model: Group) {
  const textures = new Set<Texture>()
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return
    object.geometry.dispose()
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    for (const material of materials) {
      for (const value of Object.values(material)) if (value instanceof Texture) textures.add(value)
      material.dispose()
    }
  })
  textures.forEach((texture) => texture.dispose())
}

// The hero and a modal studio are mutually exclusive. Move a single canvas
// between their hosts instead of blocking the click on a second GL context.
// The dialog can also be the first (or only) consumer on a direct visit.
let surface: { renderer: WebGLRenderer; users: number } | undefined
function acquireSurface() {
  if (!surface || surface.renderer.getContext().isContextLost()) {
    const renderer = new WebGLRenderer({ alpha:true, antialias:true, powerPreference:'low-power' })
    renderer.toneMapping = AgXToneMapping
    renderer.setClearColor(0x000000, 0)
    surface = { renderer, users:0 }
  }
  const current = surface
  current.users++
  return {
    renderer:current.renderer,
    release() {
      if (--current.users) return
      if (surface === current) surface = undefined
      current.renderer.dispose()
      if (!current.renderer.getContext().isContextLost()) current.renderer.forceContextLoss()
    },
  }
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

async function mountStudio(
  host: HTMLElement,
  signal: AbortSignal,
  initialPalette: Palette,
  initialAngle: PhaseAngle,
  preview: boolean,
  options: PhaseOptions,
) {
  const iris = options.work === 'iris' ? createIris(initialPalette) : null
  let model: Group
  let display: ReturnType<typeof acquireSurface>
  let initialStudio: DataTexture | undefined
  if (iris) model = iris.group
  else {
    const [geometry, lighting, { GLTFLoader }] = await Promise.all([
      loadAsset('/media/vesper-form.glb', signal),
      loadAsset(`/media/phase-${initialPalette}-studio.hdr`, signal),
      import('three/examples/jsm/loaders/GLTFLoader.js'),
    ])
    signal.throwIfAborted()
    model = (await new GLTFLoader().parseAsync(geometry, '/media/')).scene
    try { initialStudio = await studioTexture(lighting) }
    catch (error) { releaseModel(model); throw error }
  }
  try {
    signal.throwIfAborted()
    display = acquireSurface()
  } catch (error) {
    initialStudio?.dispose()
    if (iris) iris.dispose()
    else releaseModel(model)
    throw error
  }

  const { renderer } = display
  const canvas = renderer.domElement
  canvas.style.display = 'block'
  canvas.style.width = canvas.style.height = '100%'
  function attach() {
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

  const scene = new Scene()
  const studios = new Map<Palette, DataTexture>()
  if (initialStudio) studios.set(initialPalette, initialStudio)
  let palette = initialPalette
  let studioRequest: AbortController | undefined
  scene.environment = initialStudio ?? null
  scene.environmentIntensity = 1.12

  // Revolve around the physical center. Moving the HDR separately slides
  // the reflected light cards across the metal while its silhouette stays still.
  const pivot = new Group()
  const bounds = new Box3().setFromObject(model)
  bounds.getCenter(pivot.position)
  model.position.sub(pivot.position)
  pivot.add(model)
  scene.add(pivot)
  const glintDistance = bounds.getSize(new Vector3()).length() * 0.45
  const glint = new SpotLight(0xe4deff, 0, 0, 0.17, 0.88)
  const hitPoint = new Vector3(),
    lightPosition = new Vector3(),
    surfaceNormal = new Vector3()
  const normalMatrix = new Matrix3()
  const pointerRay = new Raycaster(),
    hitUV = new Vector2()
  let hover = false,
    aimPending = false,
    hitSurface = false,
    lastAim = -Infinity
  let glintAmount = 0
  scene.add(glint, glint.target)

  function aimGlint() {
    aimPending = false
    hitSurface = false
    if (!hover) return
    camera.updateMatrixWorld()
    pivot.updateMatrixWorld(true)
    pointerRay.setFromCamera(hitUV, camera)
    const hit = pointerRay.intersectObject(model, true)[0]
    if (!hit?.face) return
    hitPoint.copy(hit.point)
    normalMatrix.getNormalMatrix(hit.object.matrixWorld)
    surfaceNormal.copy(hit.normal ?? hit.face.normal).applyNormalMatrix(normalMatrix)
    // Reflect the orthographic sight ray across the actual surface normal. A
    // narrow, feathered beam moving along that direction only grazes this fold.
    lightPosition
      .copy(pointerRay.ray.direction)
      .reflect(surfaceNormal)
      .multiplyScalar(glintDistance)
      .add(hitPoint)
    if (glintAmount < 0.015) {
      glint.position.copy(lightPosition)
      glint.target.position.copy(hitPoint)
    }
    hitSurface = true
  }

  let angle = initialAngle
  const poses = { front: studioPose('front', !!iris), side: studioPose('side', !!iris) }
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
    controls = new OrbitControls(camera, canvas)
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
    if (!frame && !disposed && visible && active && !document.hidden)
      frame = requestAnimationFrame(tick)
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
    width = host.clientWidth
    height = host.clientHeight
    if (!width || !height) return false
    aspect = width / height
    const cap = preview ? 1.75 : 2
    const pixels = preview ? 850_000 : 1_600_000
    renderer.setDrawingBufferSize(
      width,
      height,
      Math.min(Math.max(iris ? 1.4 : 1, window.devicePixelRatio || 1), cap, Math.sqrt(pixels / (width * height))),
    )
    const frameHeight = Math.max(frameWidth / plateAspect, frameWidth / aspect)
    camera.top = frameHeight / 2
    camera.bottom = -camera.top
    camera.right = camera.top * aspect
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    resizeNeeded = false
    return true
  }
  function tick(now: number) {
    frame = 0
    if (disposed || !visible || !active || document.hidden) return
    // Follow direct manipulation more closely than the quiet idle rotation.
    const interval = transitioning || now < interactiveUntil ? 1000 / 60 : 1000 / 30
    if (now - lastPaint < interval - 1) {
      schedule()
      return
    }
    if ((resizeNeeded || canvas.parentElement !== host) && !updateSize()) return
    const dt = last ? Math.min(0.08, (now - last) / 1000) : 0
    const ease = 1 - Math.exp(-8.5 * (dt || 1 / 30))
    last = now
    lastPaint = now
    if (running && controls) controls.update(dt)
    else if (running) {
      phase += dt * 0.36
      pivot.rotation.set(
        0.043 * Math.sin(phase * 0.83),
        0.185 * Math.sin(phase),
        0.022 * Math.sin(phase * 0.61),
      )
    }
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
    scene.environmentRotation.set(lightY * 0.012, lightX * 0.029, lightX * 0.0026)
    if (iris) {
      iris.uniforms.light.value.set(lightX, lightY)
      aimPending = false
    } else if ((aimPending || (hover && (running || transitioning))) && now - lastAim > 74) {
      aimGlint()
      lastAim = now
    }
    const amount = hitSurface && hover ? 1 : 0
    glintAmount += (amount - glintAmount) * ease
    const glintMoves =
      Math.abs(amount - glintAmount) > 0.0009 ||
      (amount !== 0 &&
        glint.position.distanceToSquared(lightPosition) +
          glint.target.position.distanceToSquared(hitPoint) >
          0.00001)
    if (!glintMoves) glintAmount = amount
    if (amount) {
      glint.position.lerp(lightPosition, ease)
      glint.target.position.lerp(hitPoint, ease)
    }
    glint.color.setHex(palette === 'ion' ? 0xcceaff : 0xffe3b0)
    glint.intensity = glintAmount * glintDistance * glintDistance * 0.87
    renderer.render(scene, camera)
    if (canvas.parentElement !== host) attach()
    if (running || transitioning || lightingMoves || glintMoves || aimPending) schedule()
    else last = 0
  }
  function onMove(event: PointerEvent) {
    if (event.pointerType === 'touch' || !event.isPrimary || !active) return
    const box = input.getBoundingClientRect()
    if (!box.width || !box.height) return
    targetX = Math.max(-1, Math.min(1, (2 * (event.clientX - box.left)) / box.width - 1))
    targetY = Math.max(-1, Math.min(1, (2 * (event.clientY - box.top)) / box.height - 1))
    const art = host.getBoundingClientRect()
    hitUV.set(
      (2 * (event.clientX - art.left)) / art.width - 1,
      1 - (2 * (event.clientY - art.top)) / art.height,
    )
    hover = aimPending = true
    interactiveUntil = performance.now() + 240
    schedule()
  }
  function recenterLight() {
    hover = aimPending = hitSurface = false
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
    studioRequest?.abort()
    cancelAnimationFrame(frame)
    visibility.disconnect()
    resize.disconnect()
    preference.removeEventListener('change', onPreference)
    if (!preview) document.removeEventListener('visibilitychange', syncActivity)
    input.removeEventListener('pointermove', onMove)
    input.removeEventListener('pointerleave', recenterLight)
    window.removeEventListener('blur', recenterLight)
    signal.removeEventListener('abort', dispose)
    canvas.removeEventListener('webglcontextlost', onContextLost)
    controls?.removeEventListener('change', orbitChanged)
    controls?.removeEventListener('start', takeControl)
    controls?.dispose()
    glint.dispose()
    if (iris) iris.dispose()
    else releaseModel(model)
    studios.forEach((texture) => texture.dispose())
    if (canvas.parentElement === host) canvas.remove()
    display.release()
  }
  function onContextLost(event: Event) {
    event.preventDefault()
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
    canvas.addEventListener('webglcontextlost', onContextLost)
    const bounds = host.getBoundingClientRect()
    visible =
      bounds.width > 0 &&
      bounds.height > 0 &&
      bounds.bottom > 0 &&
      bounds.top < window.innerHeight &&
      bounds.right > 0 &&
      bounds.left < window.innerWidth
    // Keep the underlying poster visible until the first finished render.
    if (visible && active && !document.hidden) tick(performance.now())
  } catch (error) {
    dispose()
    throw error
  }

  return {
    async setPalette(next: Palette, switchSignal?: AbortSignal) {
      studioRequest?.abort()
      if (disposed || switchSignal?.aborted || next === palette) return
      if (iris) {
        iris.uniforms.solar.value = next === 'solar' ? 1 : 0
        palette = next
        schedule()
        return
      }
      const request = new AbortController()
      studioRequest = request
      const cancel = () => request.abort()
      switchSignal?.addEventListener('abort', cancel, { once: true })
      try {
        let texture = studios.get(next)
        if (!texture) {
          const data = await loadAsset(`/media/phase-${next}-studio.hdr`, request.signal)
          if (disposed || request.signal.aborted) return
          texture = await studioTexture(data)
          if (disposed || request.signal.aborted) { texture.dispose(); return }
          studios.set(next, texture)
        }
        scene.environment = texture
        palette = next
        schedule()
      } catch (error) {
        if (!request.signal.aborted) throw error
      } finally {
        switchSignal?.removeEventListener('abort', cancel)
        if (studioRequest === request) studioRequest = undefined
      }
    },
    setAperture(value: number) {
      if (!iris || disposed) return
      iris.uniforms.aperture.value = (value - 50) / 100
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
      if (controls) controls.enabled = enabled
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
  options: PhaseOptions = {},
) {
  return mountStudio(host, signal, palette, angle, true, options)
}

export function mountPhaseViewer(
  host: HTMLElement,
  signal: AbortSignal,
  palette: Palette,
  angle: PhaseAngle,
  options: PhaseOptions = {},
) {
  return mountStudio(host, signal, palette, angle, false, options)
}
