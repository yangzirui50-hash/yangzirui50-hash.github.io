import { createRenderer } from './phaseRenderer'
import type { StudioRenderer, StudioReply, StudioRequest } from './phaseTypes'

let studio: StudioRenderer
const reply = (message: StudioReply) => self.postMessage(message)

self.onmessage = async ({ data }: MessageEvent<StudioRequest>) => {
  if (data.type === 'start') {
    try {
      studio = createRenderer(data.canvas, () => reply({ type:'lost' }))
    } catch {
      reply({ type:'unavailable' })
    }
    return
  }
  if (!studio) return
  if (data.type === 'preparePhase') {
    // Start parsing code and model downloads in parallel. The actual draw
    // awaits the same module and handles failures only if still requested.
    void import('./phaseLoaders').catch(() => {})
    return
  }
  try {
    reply({ type:'painted', moving:await studio.draw(data.frame) })
  } catch {
    reply({ type:'failed' })
  }
}
