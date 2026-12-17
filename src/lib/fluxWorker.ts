import { createFluxPainter, type FluxFrame } from './fluxPainter'

const surface = new OffscreenCanvas(1, 1)
let paint: ReturnType<typeof createFluxPainter> | undefined

self.onmessage = ({ data }: MessageEvent<FluxFrame & { png?: boolean }>) => {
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
  const bitmap = surface.transferToImageBitmap()
  self.postMessage(bitmap, { transfer:[bitmap] })
}
