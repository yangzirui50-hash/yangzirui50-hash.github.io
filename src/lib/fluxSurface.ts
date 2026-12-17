import { createFluxPainter, type FluxFrame } from './fluxPainter'

function startPainter() {
  return new Worker(new URL('./fluxWorker.ts', import.meta.url), { type:'module', name:'Vector Bloom' })
}

declare global {
  interface Window {
    zyFlowPreview?: Worker & { connected?:Promise<void> }
  }
}

function previewPainter() {
  const early = window.zyFlowPreview
  delete window.zyFlowPreview
  return early ?? startPainter()
}

// Export on a short-lived worker so the live field can keep playing. Use
// the same independent CPU rasterizer when workers or PNG encoding fail.
export async function exportFluxFrame(frame: FluxFrame) {
  if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' &&
    typeof OffscreenCanvas.prototype.convertToBlob === 'function') {
    let worker: Worker | undefined
    let timeout = 0
    try {
      worker = startPainter()
      const image = await new Promise<Blob | null>(resolve => {
        timeout = window.setTimeout(() => resolve(null), 8_000)
        worker!.onmessage = e => resolve(e.data instanceof Blob ? e.data : null)
        worker!.onmessageerror = () => resolve(null)
        worker!.onerror = e => { e.preventDefault(); resolve(null) }
        worker!.postMessage({ ...frame, png:true })
      })
      if (image) return image
    } catch {
      // Restricted browsers may block module workers entirely.
    } finally {
      window.clearTimeout(timeout)
      worker?.terminate()
    }
  }
  const target = document.createElement('canvas')
  const ctx = target.getContext('2d', { alpha:false, willReadFrequently:true })
  if (!ctx) return null
  createFluxPainter(ctx)(frame)
  return new Promise<Blob | null>(resolve => target.toBlob(resolve, 'image/png'))
}

// Leave the DOM canvas in place for the carousel snapshot, immersive view
// and pointer capture. Transfer only the completed frame, never its pixels.
export function createFluxSurface(canvas: HTMLCanvasElement) {
  let worker: Worker | undefined
  let local: ReturnType<typeof createFluxPainter> | undefined
  let output: ImageBitmapRenderingContext | null = null
  let pending: ((bitmap: ImageBitmap | null) => void) | undefined
  let timer = 0
  let disposed = false

  function stopWorker() {
    window.clearTimeout(timer)
    worker?.terminate()
    worker = undefined
    pending?.(null)
    pending = undefined
  }

  function start() {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' ||
      typeof ImageBitmapRenderingContext === 'undefined') return
    try {
      worker = previewPainter()
      worker.onerror = e => { e.preventDefault(); stopWorker() }
      worker.onmessageerror = stopWorker
      worker.onmessage = ({ data }: MessageEvent<ImageBitmap>) => {
        if (!pending) { data.close(); return }
        if (timer) { window.clearTimeout(timer); timer = 0 }
        pending(data)
        pending = undefined
      }
      timer = window.setTimeout(stopWorker, 8_000)
    } catch {
      stopWorker()
    }
  }

  function present(bitmap: ImageBitmap) {
    if (canvas.width !== bitmap.width) canvas.width = bitmap.width
    if (canvas.height !== bitmap.height) canvas.height = bitmap.height
    output!.transferFromImageBitmap(bitmap)
  }

  async function draw(frame: FluxFrame) {
    if (!worker && !local) start()
    if (worker) {
      const bitmap = await new Promise<ImageBitmap | null>(resolve => {
        pending = resolve
        worker!.postMessage(frame)
      })
      if (disposed) { bitmap?.close(); return }
      if (bitmap) {
        output ??= canvas.getContext('bitmaprenderer', { alpha:false })
        if (output) { present(bitmap); return }
        bitmap.close()
        stopWorker()
      }
    }
    if (!local) {
      // If a later worker frame failed, the DOM canvas is already bound
      // to a bitmap renderer. Keep using that target with a local source.
      const surface = output ? new OffscreenCanvas(1, 1) : canvas
      const ctx = surface.getContext('2d', { alpha:false })
      if (!ctx) throw new Error('2D canvas unavailable')
      const paint = createFluxPainter(ctx)
      local = next => {
        paint(next)
        if (output) present((surface as OffscreenCanvas).transferToImageBitmap())
      }
    }
    local(frame)
  }

  return {
    connected:window.zyFlowPreview?.connected,
    draw,
    dispose() { disposed = true; stopWorker() },
  }
}
