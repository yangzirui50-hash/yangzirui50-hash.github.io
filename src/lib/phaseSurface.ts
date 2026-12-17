import type { StudioFrame, StudioRenderer, StudioReply, StudioRequest } from './phaseTypes'

type LightChange = {
  palette: StudioFrame['palette']
  request: AbortController
  signal: AbortSignal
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
  let pending: { resolve: (moving: boolean) => void; reject: (error: Error) => void } | undefined
  let started = false
  let unavailable = false
  let closed = false
  let startupTimer = 0
  const lit = new Set<StudioFrame['palette']>()
  const owners = new Map<() => void, () => void>()
  let nextLight: LightChange | undefined
  let idle = 0

  function lost() {
    if (closed) return
    if (shared === surface) shared = undefined
    for (const notify of [...owners.keys()]) notify()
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
      const { createRenderer } = await import('./phaseRenderer')
      if (closed) return false
      local = createRenderer(canvas, lost)
    }
    return local.draw(frame)
  }

  // A palette change must not put a network request in front of camera
  // input. Keep drawing with the current light until the new HDR is ready.
  function prepareLight(palette: StudioFrame['palette'], owner: AbortSignal) {
    const request = new AbortController()
    const signal = AbortSignal.any([request.signal, owner])
    const change: LightChange = { palette, request, signal }
    void loadAsset(`/media/phase-${palette}-studio.hdr`, signal).then(
      data => { change.data = data },
      () => { change.failed = true },
    ).then(() => {
      if (nextLight === change && !closed) owners.forEach(refresh => refresh())
    })
    return change
  }

  let queue = Promise.resolve()
  async function paint(frame: StudioFrame, signal: AbortSignal) {
    if (signal.aborted || closed) return false
    if (nextLight && (nextLight.signal.aborted || frame.work !== 'phase' || nextLight.palette !== frame.palette)) {
      nextLight.request.abort()
      nextLight = undefined
    }
    // Start both downloads alongside worker startup, and cancel them on a
    // sculpture change. A slow GLB must never hold up a return to Iris Loop.
    if (frame.work === 'phase' && !lit.size) {
      if (worker) worker.postMessage({ type:'preparePhase' } satisfies StudioRequest)
      else void import('./phaseLoaders').catch(() => {})
      const [geometry, lighting] = await Promise.all([
        loadAsset('/media/vesper-form.glb', signal),
        loadAsset(`/media/phase-${frame.palette}-studio.hdr`, signal),
      ])
      if (signal.aborted || closed) return false
      frame.geometry = geometry
      frame.lighting = lighting
    } else if (frame.work === 'phase' && !lit.has(frame.palette)) {
      nextLight ??= prepareLight(frame.palette, signal)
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
    if (frame.work === 'phase') lit.add(frame.palette)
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
    nextLight?.request.abort()
    worker?.terminate()
    // Never dispose a material while Three is polling its shader program.
    if (local) void queue.then(() => local?.dispose())
    canvas.remove()
  }

  function acquire(notify: () => void, refresh: () => void) {
    window.clearTimeout(idle)
    owners.set(notify, refresh)
    return {
      get canvas() { return canvas },
      draw,
      release() {
        owners.delete(notify)
        // React unmounts one sculpture just before mounting its replacement.
        if (!owners.size && !closed) idle = window.setTimeout(dispose, 350)
      },
    }
  }
  const surface = { acquire }
  startWorker()
  return surface
}

let shared: ReturnType<typeof createSurface> | undefined
export function acquireSurface(onLost: () => void, refresh: () => void) {
  shared ??= createSurface()
  return shared.acquire(onLost, refresh)
}
