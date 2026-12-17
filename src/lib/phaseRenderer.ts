import {
  AgXToneMapping, Box3, DataTexture, EquirectangularReflectionMapping, Group,
  LinearFilter, LinearSRGBColorSpace, Matrix3, Mesh, OrthographicCamera, Raycaster,
  RGBAFormat, Scene, SpotLight, Texture, Vector2, Vector3, WebGLRenderer,
} from 'three'
import type { Palette } from '../hooks/usePalette'
import type { StudioFrame, StudioRenderer } from './phaseTypes'
import { createIris } from './irisForm'
import { decodePhase, restorePhase } from './phaseCodec'
import type { BufferAttribute } from 'three'

async function studioTexture(lighting: ArrayBuffer) {
  const { HDRLoader } = await import('./phaseLoaders')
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

function createScene(model: Group, iris: ReturnType<typeof createIris> | null) {
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 80)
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
  let hitSurface = false
  let glintAmount = 0
  let lastPreview: boolean | undefined
  scene.add(glint, glint.target)

  function aimGlint() {
    hitSurface = false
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

  function update(frame: StudioFrame, environment?: DataTexture) {
    const { aspect, halfHeight, lightX, lightY, palette, hover, ease, phase } = frame
    camera.position.fromArray(frame.position)
    camera.quaternion.fromArray(frame.rotation)
    camera.zoom = frame.zoom
    camera.top = halfHeight
    camera.bottom = -halfHeight
    camera.right = halfHeight * aspect
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    if (lastPreview !== frame.preview) {
      hitSurface = false
      glintAmount = 0
      lastPreview = frame.preview
    }
    pivot.rotation.set(
      0.043 * Math.sin(phase * 0.83),
      0.185 * Math.sin(phase),
      0.022 * Math.sin(phase * 0.61),
    )
    scene.environment = environment ?? null
    scene.environmentRotation.set(lightY * 0.012, lightX * 0.029, lightX * 0.0026)
    if (iris) {
      iris.uniforms.solar.value = palette === 'solar' ? 1 : 0
      iris.uniforms.light.value.set(lightX, lightY)
      iris.uniforms.aperture.value = frame.aperture
      return false
    }
    if (!hover) hitSurface = false
    else if (frame.aim) {
      hitUV.set(frame.hitX, frame.hitY)
      aimGlint()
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
    return glintMoves
  }

  return {
    scene, camera, update,
    dispose() {
      glint.dispose()
      if (iris) iris.dispose()
      else releaseModel(model)
    },
  }
}

// The same implementation runs in a dedicated worker and on browsers that
// need the DOM canvas fallback. Only a requested sculpture and palette load.
export function createRenderer(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  lost: () => void,
): StudioRenderer {
  const renderer = new WebGLRenderer({ canvas, alpha:true, antialias:true, powerPreference:'low-power' })
  renderer.toneMapping = AgXToneMapping
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.addEventListener('webglcontextlost', lost)
  const abort = new AbortController()
  const { signal } = abort
  type Model = ReturnType<typeof createScene>
  const models = new Map<StudioFrame['work'], Model>()
  const studios = new Map<Palette, DataTexture>()
  let refine: ((detail: ArrayBuffer) => void) | undefined

  async function loadPhase(geometry: ArrayBuffer) {
    const { GLTFLoader } = await import('./phaseLoaders')
    signal.throwIfAborted()
    const indices = decodePhase(geometry)
    const { scene, parser } = await new GLTFLoader().parseAsync(geometry, '/media/')
    if (indices.length && !signal.aborted) {
      const fields: BufferAttribute[] = await Promise.all(indices.map(i => parser.getDependency('accessor', i)))
      // Reuse the live GLTF attributes. No second scene, shader compilation,
      // camera reset or cross-fade when the final precision bytes arrive.
      refine = detail => {
        restorePhase(fields.map(field => field.array as Float32Array), new Uint8Array(detail))
        for (const field of fields) field.needsUpdate = true
      }
    }
    if (signal.aborted) releaseModel(scene)
    else models.set('phase', createScene(scene, null))
  }

  async function loadStudio(palette: Palette, lighting: ArrayBuffer) {
    const texture = await studioTexture(lighting)
    if (signal.aborted) texture.dispose()
    else studios.set(palette, texture)
  }

  // The client allows one outstanding frame, so preview and full screen
  // never race to initialize duplicate GL resources or resize the canvas.
  async function draw(frame: StudioFrame) {
    const { work, palette, width, height } = frame
    const first = !models.has(work)
    if (work === 'iris' && first) {
      const iris = createIris(palette)
      models.set(work, createScene(iris.group, iris))
    } else if (work === 'phase' && frame.lighting) {
      await Promise.all([
        first && frame.geometry && loadPhase(frame.geometry),
        !studios.has(palette) && loadStudio(palette, frame.lighting),
      ])
      signal.throwIfAborted()
    }
    if (work === 'phase' && frame.precision && refine) {
      refine(frame.precision)
      refine = undefined
    }
    const model = models.get(work)!
    const moving = model.update(frame, work === 'phase' ? studios.get(palette) : undefined)
    if (width !== canvas.width || height !== canvas.height) renderer.setDrawingBufferSize(width, height, 1)
    if (first && renderer.extensions.has('KHR_parallel_shader_compile')) {
      await renderer.compileAsync(model.scene, model.camera)
      signal.throwIfAborted()
    }
    renderer.render(model.scene, model.camera)
    return moving
  }

  return {
    draw,
    dispose() {
      abort.abort()
      renderer.domElement.removeEventListener('webglcontextlost', lost)
      for (const model of models.values()) model.dispose()
      for (const texture of studios.values()) texture.dispose()
      renderer.dispose()
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss()
    },
  }
}
