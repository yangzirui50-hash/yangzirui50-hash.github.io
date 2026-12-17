import type { StudioFrame, StudioRenderer, StudioReply, StudioRequest } from './phaseTypes'

type Owner = { work: StudioFrame['work']; onLost?: () => void; refresh?: () => void }
type LocalModules = {
  renderer: () => Promise<typeof import('./phaseRenderer')>
  parsers: () => Promise<typeof import('./phaseLoaders')>
}

type LightChange = {
  palette: StudioFrame['palette']
  request: AbortController
  data?: ArrayBuffer
  failed?: boolean
}

async function loadAsset(path: string, signal: AbortSignal) {
  const response = await fetch(path, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(18_000)]),
  })
  if (!response.ok) throw new Error('三维素材加载失败')
  return response.arrayBuffer()
}

// One canvas is lent to whichever view is visible. Keep at most one frame
// in flight. Pointer changes during a slow frame are sampled on the next one.
function createSurface() {
  let canvas = document.createElement('canvas')
  let worker: Worker | undefined
  let local: StudioRenderer | undefined
  let modules: LocalModules
  let pending: { resolve: (moving: boolean) => void; reject: (error: Error) => void } | undefined
  let started = false
  let unavailable = false
  let closed = false
  let startupTimer = 0
  const lit = new Set<StudioFrame['palette']>()
  const owners = new Set<Owner>()
  let initial: ReturnType<typeof startPhase> | undefined
  let nextLight: LightChange | undefined
  let idle = 0

  function lost() {
    if (closed) return
    if (shared === surface) shared = undefined
    for (const owner of [...owners]) owner.onLost?.()
    dispose()
  }

  function failed(message: string) {
    window.clearTimeout(startupTimer)
    pending?.reject(new Error(message))
    pending = undefined
  }

  function unavailableWorker() {
    if (closed) return
    if (started) { lost(); return }
    unavailable = true
    worker?.terminate()
    worker = undefined
    // A transferred canvas cannot also be a DOM WebGL target.
    canvas = document.createElement('canvas')
    failed('Offscreen WebGL unavailable')
  }

  function startWorker() {
    if (typeof Worker === 'undefined' || !canvas.transferControlToOffscreen) return
    try {
      worker = new Worker(new URL('./phaseWorker.ts', import.meta.url), { type:'module', name:'ZY Parallax' })
      worker.onerror = event => {
        event.preventDefault()
        unavailableWorker()
      }
      worker.onmessageerror = unavailableWorker
      worker.onmessage = ({ data }: MessageEvent<StudioReply>) => {
        if (data.type === 'lost') { lost(); return }
        if (data.type === 'unavailable') { unavailableWorker(); return }
        if (data.type === 'failed') { failed('Unable to render sculpture'); return }
        if (data.type === 'painted') {
          if (!started) window.clearTimeout(startupTimer)
          started = true
          pending?.resolve(data.moving)
          pending = undefined
        }
      }
      const offscreen = canvas.transferControlToOffscreen()
      worker.postMessage({ type:'start', canvas:offscreen } satisfies StudioRequest, [offscreen])
    } catch {
      unavailableWorker()
    }
  }

  async function render(frame: StudioFrame) {
    if (closed) return false
    if (worker) {
      try {
        return await new Promise<boolean>((resolve, reject) => {
          pending = { resolve, reject }
          // Some embedded browsers expose OffscreenCanvas but never start
          // module workers. Don't leave the preview and all retries waiting.
          if (!started) startupTimer = window.setTimeout(unavailableWorker, 12_000)
          // The two optional buffers are sent only on the first use. Leave
          // them readable in case worker startup needs the local fallback.
          worker!.postMessage({ type:'draw', frame } satisfies StudioRequest)
        })
      } catch (error) {
        if (!unavailable || closed) throw error
      }
    }
    if (!local) {
      const { createRenderer } = await modules.renderer()
      if (closed) return false
      local = createRenderer(canvas, lost)
    }
    return local.draw(frame)
  }

  // A palette change must not put a network request in front of camera
  // input. Keep drawing with the current light until the new HDR is ready.
  function prepareLight(palette: StudioFrame['palette']) {
    const request = new AbortController()
    const change: LightChange = { palette, request }
    void loadAsset(`/media/phase-${palette}-studio.hdr`, request.signal).then(
      data => { change.data = data },
      () => { change.failed = true },
    ).then(() => {
      if (nextLight === change && !closed) owners.forEach(owner => owner.refresh?.())
    })
    return change
  }

  // Download the first model alongside the camera module and the worker.
  // Both views can be waiting on this pair, even before either can draw.
  function startPhase(palette: StudioFrame['palette']) {
    if (worker) worker.postMessage({ type:'preparePhase' } satisfies StudioRequest)
    const request = new AbortController()
    const geometry = loadAsset('/media/vesper-form.glb', request.signal)
    const lighting = loadAsset(`/media/phase-${palette}-studio.hdr`, request.signal)
    // Observe early failures now. The first draw handles them through the
    // regular retry path, unless all viewers were closed in the meantime.
    void Promise.all([geometry, lighting]).catch(() => {})
    return { request, geometry, lighting, palette }
  }

  let queue = Promise.resolve()
  async function paint(frame: StudioFrame, signal: AbortSignal) {
    if (signal.aborted || closed) return false
    if (nextLight && (frame.work !== 'phase' || nextLight.palette !== frame.palette)) {
      nextLight.request.abort()
      nextLight = undefined
    }
    if (frame.work === 'phase' && !lit.size) {
      const first = initial ??= startPhase(frame.palette)
      try {
        const [geometry, lighting] = await Promise.all([
          first.geometry,
          frame.palette === first.palette ? first.lighting :
            loadAsset(`/media/phase-${frame.palette}-studio.hdr`, first.request.signal),
        ])
        if (signal.aborted || closed) return false
        frame.geometry = geometry
        frame.lighting = lighting
      } catch (error) {
        first.request.abort()
        if (initial === first) initial = undefined
        throw error
      }
    } else if (frame.work === 'phase' && !lit.has(frame.palette)) {
      nextLight ??= prepareLight(frame.palette)
      if (nextLight.failed) {
        nextLight = undefined
        throw new Error('三维光照加载失败')
      }
      if (nextLight.data) {
        frame.lighting = nextLight.data
        nextLight = undefined
      } else {
        frame.palette = lit.values().next().value!
      }
    }
    const moving = await render(frame)
    if (frame.work === 'phase') {
      lit.add(frame.palette)
      // Keep the buffers until the first frame is ready. A dialog can
      // acquire the same surface while the preview is compiling shaders.
      initial?.request.abort()
      initial = undefined
    }
    return moving
  }

  function draw(frame: StudioFrame, signal: AbortSignal) {
    const result = queue.then(() => paint(frame, signal))
    queue = result.then(() => {}, () => {})
    return result
  }

  function dispose() {
    if (closed) return
    closed = true
    window.clearTimeout(idle)
    if (shared === surface) shared = undefined
    failed('Studio closed')
    initial?.request.abort()
    nextLight?.request.abort()
    worker?.terminate()
    // Never dispose a material while Three is polling its shader program.
    if (local) void queue.then(() => local?.dispose())
    canvas.remove()
  }

  function acquire(work: StudioFrame['work'], palette: StudioFrame['palette'], signal: AbortSignal) {
    window.clearTimeout(idle)
    const owner: Owner = { work }
    owners.add(owner)
    function release() {
      if (!owners.delete(owner)) return
      signal.removeEventListener('abort', release)
      // A theme change can still be loading when a visitor closes the
      // dialog. The preview can use that same light as soon as it arrives.
      if (![...owners].some(view => view.work === 'phase')) {
        initial?.request.abort()
        initial = undefined
        nextLight?.request.abort()
        nextLight = undefined
      }
      // React unmounts one sculpture just before mounting its replacement.
      if (!owners.size && !closed) idle = window.setTimeout(dispose, 350)
    }
    signal.addEventListener('abort', release, { once:true })
    if (work === 'phase' && !lit.size) initial ??= startPhase(palette)
    return {
      get canvas() { return canvas },
      draw,
      release,
      connect(onLost: () => void, refresh: () => void, fallback: LocalModules) {
        if (closed) throw new Error('Studio closed')
        modules = fallback
        if (!worker && work === 'phase' && !lit.size) void modules.parsers().catch(() => {})
        owner.onLost = onLost
        owner.refresh = refresh
      },
    }
  }
  const surface = { acquire }
  startWorker()
  return surface
}

let shared: ReturnType<typeof createSurface> | undefined
export function acquireSurface(work: StudioFrame['work'], palette: StudioFrame['palette'], signal: AbortSignal) {
  if (signal.aborted) throw signal.reason
  shared ??= createSurface()
  return shared.acquire(work, palette, signal)
}

export type StudioSurface = ReturnType<typeof acquireSurface>
