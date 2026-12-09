import {
  ACESFilmicToneMapping, Box3, DataTexture, EquirectangularReflectionMapping,
  LinearFilter, LinearSRGBColorSpace, Mesh, PerspectiveCamera, Scene, RGBAFormat, Sphere, Spherical, Vector3, WebGLRenderer,
} from 'three'
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

async function loadAsset(path: string, signal: AbortSignal) {
  const response = await fetch(path, { signal })
  if (!response.ok) throw new Error('三维素材加载失败')
  return response.arrayBuffer()
}

export async function mountPhaseViewer(host: HTMLElement, signal: AbortSignal) {
  const [geometry, lighting] = await Promise.all([
    loadAsset('/media/phase-form.glb', signal),
    loadAsset('/media/phase-studio.hdr', signal),
  ])
  const hdr = new HDRLoader().parse(lighting)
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
  try {
    renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  } catch (error) {
    releaseModel()
    throw error
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  renderer.domElement.setAttribute('aria-label', 'Phase Form 三维模型，拖动旋转，滚轮缩放')
  const scene = new Scene()
  const environment = new DataTexture(hdr.data, hdr.width, hdr.height, RGBAFormat, hdr.type)
  environment.colorSpace = LinearSRGBColorSpace
  environment.mapping = EquirectangularReflectionMapping
  environment.minFilter = environment.magFilter = LinearFilter
  environment.flipY = true
  environment.needsUpdate = true
  scene.environment = environment
  scene.environmentIntensity = 1
  scene.add(model.scene)
  const bounds = new Box3().setFromObject(model.scene)
  const sphere = bounds.getBoundingSphere(new Sphere())
  model.scene.position.sub(sphere.center)
  const camera = new PerspectiveCamera(36, 1, .01, 1000)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enablePan = false
  controls.minDistance = sphere.radius * 1.7
  controls.maxDistance = sphere.radius * 8
  host.appendChild(renderer.domElement)
  const render = () => renderer.render(scene, camera)
  const reset = () => {
    const narrow = Math.min(1, camera.aspect)
    const distance = sphere.radius * (camera.aspect >= 1 ? 2.35 : 2.9) / narrow
    camera.position.set(.26213, .84558, .46507).normalize().multiplyScalar(distance)
    controls.target.set(0, 0, 0)
    controls.update()
    render()
  }
  const resize = () => {
    const {clientWidth: width, clientHeight: height} = host
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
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
    turn(step: number) {
      const offset = camera.position.clone().sub(controls.target)
      const spherical = new Spherical().setFromVector3(offset)
      spherical.theta += step * Math.PI / 8
      camera.position.copy(new Vector3().setFromSpherical(spherical).add(controls.target))
      controls.update()
    },
    dispose() {
      observer.disconnect()
      controls.removeEventListener('change', render)
      controls.dispose()
      releaseModel()
      environment.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
