import { marker } from './phaseCodec'

// In production Vite supplies the hashed transport URL and checked sizes.
// Keep the original GLB for development, older browsers and interrupted loads.
declare const __PHASE_STREAM__: { url:string; preview:number; total:number }

declare global {
  interface Window {
    zyPhasePreview?: { request:AbortController; response:Promise<Response> }
  }
}

function requestStream(signal: AbortSignal) {
  const early = window.zyPhasePreview
  if (!early) return fetch(__PHASE_STREAM__.url, { signal })
  delete window.zyPhasePreview
  signal.addEventListener('abort', () => early.request.abort(), { once:true })
  return early.response
}

async function streamModel(signal: AbortSignal, refine: (detail: ArrayBuffer) => void) {
  const { preview, total } = __PHASE_STREAM__
  const response = await requestStream(signal)
  if (!response.ok || !response.body) throw new Error('Phase Form stream unavailable')
  const reader = response.body.pipeThrough(new DecompressionStream('gzip')).getReader()
  const buffer = new Uint8Array(total)
  let loaded = 0
  async function read(first: boolean) {
    while (true) {
      const { value, done } = await reader.read()
      if (done) {
        if (loaded !== total) throw new Error('Incomplete model')
        return
      }
      buffer.set(value, loaded)
      loaded += value.length
      if (first && loaded >= preview) return
    }
  }
  try {
    await read(true)
    if (new DataView(buffer.buffer).getUint32(0, true) !== marker) throw new Error('Invalid model stream')
  } catch (error) {
    void reader.cancel().catch(() => {})
    throw error
  }
  // A slow detail tail must never block orbit controls. Only apply the
  // refinement after the browser has checked the entire gzip stream.
  void read(false).then(() => {
    if (!signal.aborted) refine(buffer.buffer.slice(preview))
  }, () => { /* The complete preview remains usable if the connection drops. */ })
  return buffer.buffer.slice(0, preview)
}

export async function loadPhaseModel(owner: AbortSignal, refine: (detail: ArrayBuffer) => void) {
  const signal = AbortSignal.any([owner, AbortSignal.timeout(18_000)])
  if (import.meta.env.PROD && typeof DecompressionStream !== 'undefined') {
    try {
      return await streamModel(signal, refine)
    } catch (error) {
      if (signal.aborted) throw error
    }
  }
  const original = await fetch('/media/vesper-form.glb', { signal })
  if (!original.ok) throw new Error('三维模型加载失败')
  return original.arrayBuffer()
}
