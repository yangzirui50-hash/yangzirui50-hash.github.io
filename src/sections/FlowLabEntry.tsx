import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, Blend, X } from 'lucide-react'
import type { useFlowSettings } from '../hooks/useFlowSettings'
import { usePalette } from '../hooks/usePalette'
import { currentAnchorId, replaceAnchor } from '../lib/anchor'
import { galleryAnchors } from '../data/exhibits'
import { flowLink, readGalleryLink, type FlowView } from '../lib/galleryLinks'

type Experiment = typeof import('./FlowLab')['default']
type Request = { view: FlowView; mode: string; split: number }

function readRequest(): Request | null {
  if (currentAnchorId() !== galleryAnchors.flow || location.hash.length > 480) return null
  const query = new URLSearchParams(location.hash.split('?')[1])
  const mode = query.get('lab')
  if (!mode) return null
  const shared = readGalleryLink()
  const value = Number(query.get('split') ?? 50)
  return {
    view: shared?.id === 'flow' ? shared.view : {
      shape:'bloom', palette:document.documentElement.dataset.palette === 'solar' ? 'solar' : 'ion',
      strength:.92, moment:{ time:9.6, x:.51, y:.46, spin:1.12 },
    },
    mode, split:Number.isInteger(value) && value >= 0 && value <= 100 ? value : 50,
  }
}

export default function FlowLabEntry({ settings }: { settings: ReturnType<typeof useFlowSettings> }) {
  const { palette } = usePalette()
  const button = useRef<HTMLButtonElement>(null)
  const modal = useRef<HTMLDialogElement>(null)
  const [request, setRequest] = useState(readRequest)
  const [Lab, setLab] = useState<Experiment | null>(null)
  const [failed, setFailed] = useState(false)
  const active = !!request
  useEffect(() => {
    const follow = () => setRequest(readRequest())
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [])
  useEffect(() => {
    if (!active) return
    modal.current!.showModal()
    let detached = false
    void import('./FlowLab').then(
      module => { if (!detached) setLab(() => module.default) },
      () => { if (!detached) setFailed(true) },
    )
    return () => { detached = true }
  }, [active])
  function close(view?: FlowView) {
    if (view) {
      settings.setStrength(view.strength)
      settings.setShape(view.shape)
      settings.moment.current = view.moment
      settings.seek(view.moment.time)
      replaceAnchor(flowLink(view))
    } else if (readRequest()) {
      const from = readGalleryLink()
      replaceAnchor(from?.id === 'flow' ? flowLink(from.view) : galleryAnchors.flow)
    }
    modal.current?.close()
    setRequest(null)
    const trigger = button.current
    trigger?.focus({ preventScroll:true })
    if (trigger) {
      const bounds = trigger.getBoundingClientRect()
      const headerHeight = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0
      if (bounds.top < headerHeight || bounds.bottom > window.innerHeight) {
        trigger.scrollIntoView({ block:'center', behavior:'instant' })
      }
    }
  }
  return <>
    <button type="button" className="vg-lab-trigger" ref={button} aria-haspopup="dialog" onClick={() => {
      setFailed(false)
      setRequest({ mode:'depth', split:50, view:{
        shape:settings.shape, strength:settings.strength, palette, moment:{ ...settings.moment.current },
      } })
    }}><Blend size={17} aria-hidden="true" />创作实验<ArrowUpRight size={14} aria-hidden="true" /></button>
    {request && createPortal(<dialog className="flow-lab" ref={modal} aria-label="Vector Bloom 创作实验"
      onCancel={event => { if (event.target === event.currentTarget) { event.preventDefault(); close() } }}
      onPointerDown={e => e.stopPropagation()} onPointerUp={e => e.stopPropagation()}
      onKeyDown={e => e.stopPropagation()}>
      {Lab ? <Lab initial={request} close={close} /> : <div className="lab-wait">
        <span role="status">{failed ? '实验暂时无法载入，关闭后可以重试。' : '正在准备同一时刻的两幅光场…'}</span>
        <button type="button" aria-label="关闭创作实验" onClick={() => close()}><X /></button>
      </div>}
    </dialog>, document.body)}
  </>
}
