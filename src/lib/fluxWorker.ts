import { createFluxPainter, type FluxFrame } from './fluxPainter'

const surface = new OffscreenCanvas(1, 1)
let paint: ReturnType<typeof createFluxPainter> | undefined

self.onmessage = ({ data }: MessageEvent<FluxFrame & { png?: boolean }>) => {
  const first = !paint
  if (!paint) {
    const context = surface.getContext('2d', { alpha:false, willReadFrequently:!!data.png })
    if (!context) throw new Error('Offscreen 2D canvas unavailable')
    paint = createFluxPainter(context)
  }
  paint(data)
  if (data.png) {
    void surface.convertToBlob({ type:'image/png' }).then(
      blob => self.postMessage(blob),
      () => self.postMessage(null),
    )
    return
  }
  // A cold gradient pipeline can still be compiling after paint() returns.
  // Wait for just the first frame here, before the compositor takes ownership.
  // Never read back during animation, dragging, or on the main thread.
  if (first) {
    try { surface.getContext('2d')?.getImageData(0, 0, 1, 1) }
    catch { /* Pixel reads are optional in privacy-restricted browsers. */ }
  }
  const bitmap = surface.transferToImageBitmap()
  self.postMessage(bitmap, { transfer:[bitmap] })
}
