import {
  AgXToneMapping, DataTexture, EquirectangularReflectionMapping,
  LinearFilter, LinearSRGBColorSpace, Mesh, OrthographicCamera, Scene, RGBAFormat, Vector3, WebGLRenderer,
} from 'three'
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Palette } from '../hooks/usePalette'
import type { PhaseAngle } from '../data/exhibits'

// Orthographic cameras from the two studio plates, in glTF coordinates.
const cameras = {
  front: { target: [0.24622, -0.11533, -0.22473], direction: [0.31635, 0.35736, 0.87876], roll: -0.18, width: 4.92005 },
  side: { target: [0.15189, -0.04023, -0.05827], direction: [-0.64249, 0.45212, 0.61870], roll: 0.14, width: 4.69822 },
} as const

async function loadAsset(path: string, signal: AbortSignal) {
  const response = await fetch(path, { signal })
  if (!response.ok) throw new Error('三维素材加载失败')
  return response.arrayBuffer()
}

function studioTexture(lighting: ArrayBuffer) {
  const hdr = new HDRLoader().parse(lighting)
  const texture = new DataTexture(hdr.data, hdr.width, hdr.height, RGBAFormat, hdr.type)
  texture.colorSpace = LinearSRGBColorSpace
  texture.mapping = EquirectangularReflectionMapping
  texture.minFilter = texture.magFilter = LinearFilter
  texture.flipY = true
  texture.needsUpdate = true
  return texture
}

export async function mountPhaseViewer(host: HTMLElement, signal: AbortSignal, initialPalette: Palette, angle: PhaseAngle) {
  const [geometry, lighting] = await Promise.all([
    loadAsset('/media/phase-fold.glb', signal),
    loadAsset(`/media/phase-${initialPalette}-studio.hdr`, signal),
  ])
  const model = await new GLTFLoader().parseAsync(geometry, '/media/')
  const releaseModel = () => model.scene.traverse(object => {
    if (object instanceof Mesh) {
      object.geometry.dispose()
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      materials.forEach(material => material.dispose())
    }
  })
  if (signal.aborted) { releaseModel(); throw new DOMException('Closed', 'AbortError') }
  let renderer: WebGLRenderer
  let environment: DataTexture | undefined
  try {
    environment = studioTexture(lighting)
    renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  } catch (error) {
    environment?.dispose()
    releaseModel()
    throw error
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.toneMapping = AgXToneMapping
  renderer.toneMappingExposure = 1
  renderer.domElement.setAttribute('aria-label', 'Phase Form 三维模型，拖动旋转，滚轮缩放')
  const scene = new Scene()
  let palette = initialPalette
  scene.environment = environment
  scene.environmentIntensity = 1
  scene.add(model.scene)
  const pose = cameras[angle]
  const direction = new Vector3().fromArray(pose.direction).normalize()
  const target = new Vector3().fromArray(pose.target)
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 80)
  camera.up.applyAxisAngle(direction, pose.roll)
  camera.position.copy(direction).multiplyScalar(15).add(target)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enablePan = false
  controls.minZoom = 0.55
  controls.maxZoom = 3
  host.appendChild(renderer.domElement)
  const render = () => renderer.render(scene, camera)
  const reset = () => {
    camera.zoom = 1
    camera.updateProjectionMatrix()
    camera.position.copy(direction).multiplyScalar(15).add(target)
    controls.target.copy(target)
    controls.update()
    render()
  }
  const resize = () => {
    const {clientWidth: width, clientHeight: height} = host
    if (!width || !height) return
    renderer.setSize(width, height, false)
    const aspect = width / height
    const frameHeight = Math.max(pose.width / (1320 / 1020), pose.width / aspect)
    camera.top = frameHeight / 2
    camera.bottom = -camera.top
    camera.right = camera.top * aspect
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    render()
  }
  resize()
  reset()
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  controls.addEventListener('change', render)
  return {
    reset,
    async setPalette(next: Palette, switchSignal: AbortSignal) {
      if (next === palette) return
      const data = await loadAsset(`/media/phase-${next}-studio.hdr`, switchSignal)
      if (signal.aborted || switchSignal.aborted) return
      const previous = environment
      environment = studioTexture(data)
      scene.environment = environment
      palette = next
      render()
      previous?.dispose()
    },
    turn(step: number) {
      const offset = camera.position.clone().sub(controls.target)
      offset.applyAxisAngle(camera.up, step * Math.PI / 8)
      camera.position.copy(offset.add(controls.target))
      controls.update()
    },
    dispose() {
      observer.disconnect()
      controls.removeEventListener('change', render)
      controls.dispose()
      releaseModel()
      environment?.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
