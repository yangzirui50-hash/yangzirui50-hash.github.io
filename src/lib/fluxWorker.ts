import { createFluxPainter, type FluxFrame } from './fluxPainter'

const surface = new OffscreenCanvas(1, 1)
let paint: ReturnType<typeof createFluxPainter> | undefined

type Request = (FluxFrame & { png?: boolean }) | { prepare:true; palette:FluxFrame['palette'] }

self.onmessage = ({ data }: MessageEvent<Request | 'connect'>) => {
  if (data === 'connect') { self.postMessage('ready'); return }
  const preparing = 'prepare' in data
  const first = !paint
  if (!paint) {
    const context = surface.getContext('2d', { alpha:false, willReadFrequently:!preparing && !!data.png })
    if (!context) throw new Error('Offscreen 2D canvas unavailable')
    paint = createFluxPainter(context)
  }
  // A small, unpresented rendering exercises the same gradients and blend
  // modes. The first visible frame always uses the measured gallery size.
  paint(preparing ? {
    w:160, h:96, ratio:1, palette:data.palette, strength:.6, shape:'bloom',
    time:0, x:.5, y:.5, spin:0,
  } : data)
  if (!preparing && data.png) {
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
  if (preparing) { bitmap.close(); return }
  self.postMessage(bitmap, { transfer:[bitmap] })
}
