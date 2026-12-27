import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, Blend, X } from 'lucide-react'
import type { useFlowSettings } from '../hooks/useFlowSettings'
import { applyPalette, usePalette } from '../hooks/usePalette'
import { currentAnchorId, replaceAnchor } from '../lib/anchor'
import { galleryAnchors } from '../data/exhibits'
import { flowLink, readGalleryLink, type FlowView } from '../lib/galleryLinks'
import { labLink, newLab, type LabSession } from '../lib/labSession'

type Experiment = typeof import('./FlowLab')['default']
type Request = { initial: LabSession; play: boolean; resumed?: boolean; returnTo:string; projectY?:number }
function readRequest(): Request | null {
  if (currentAnchorId() !== galleryAnchors.flow || location.hash.length > 480) return null
  const query = new URLSearchParams(location.hash.split('?')[1])
  if (!query.has('lab')) return null
  const shared = readGalleryLink()
  const initial = newLab(shared?.id === 'flow' ? shared.view : {
    shape:'bloom', palette:document.documentElement.dataset.palette === 'solar' ? 'solar' : 'ion',
    strength:.92, moment:{ time:9.6, x:.51, y:.46, spin:1.12 },
  }, query)
  return {
    initial, play:initial.mode === 'process' && !query.has('stage'),
    returnTo:shared?.id === 'flow' ? flowLink(shared.view) : galleryAnchors.flow,
    projectY:history.state?.labCaller === 'zy-parallax' ? history.state.scrollY : undefined,
  }
}

export default function FlowLabEntry({ settings }: { settings: ReturnType<typeof useFlowSettings> }) {
  const { palette } = usePalette()
  const button = useRef<HTMLButtonElement>(null)
  const modal = useRef<HTMLDialogElement>(null)
  const snapshot = useRef<LabSession | null>(null)
  const [request, setRequest] = useState(readRequest)
  const [Lab, setLab] = useState<Experiment | null>(null)
  const [failed, setFailed] = useState(false)
  const active = !!request
  const projectY = request?.projectY
  const lastExperiment = settings.lastExperiment
  useEffect(() => {
    const follow = () => {
      if (snapshot.current) lastExperiment.current = snapshot.current
      snapshot.current = null
      const next = readRequest()
      setFailed(false)
      setRequest(next)
      if (!next && projectY !== undefined && currentAnchorId() === 'zy-parallax') {
        requestAnimationFrame(() => {
          if (currentAnchorId() !== 'zy-parallax') return
          const link = document.querySelector<HTMLElement>('.case-open-gallery')
          if (!link) return
          window.scrollTo({ top:projectY, behavior:'instant' })
          link.focus({ preventScroll:true })
          const rect = link.getBoundingClientRect()
          const top = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0
          if (rect.top < top || rect.bottom > innerHeight) link.scrollIntoView({ block:'center', behavior:'instant' })
        })
      }
    }
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [projectY, lastExperiment])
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
    if (snapshot.current) settings.lastExperiment.current = snapshot.current
    snapshot.current = null
    if (!view && projectY !== undefined && history.state?.labCaller === 'zy-parallax') {
      history.back()
      return
    }
    if (view) {
      if (history.state?.labCaller) history.replaceState(null, '', location.href)
      applyPalette(view.palette)
      settings.setStrength(view.strength)
      settings.setShape(view.shape)
      settings.moment.current = view.moment
      settings.seek(view.moment.time)
      replaceAnchor(flowLink(view))
    } else if (request) replaceAnchor(request.returnTo)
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

  function galleryView(): FlowView {
    return { shape:settings.shape, strength:settings.strength, palette, moment:{ ...settings.moment.current } }
  }
  return <>
    <button type="button" className="vg-lab-trigger" ref={button} aria-haspopup="dialog" onClick={() => {
      setFailed(false)
      const previous = settings.lastExperiment.current
      const returnTo = currentAnchorId() === galleryAnchors.flow ? location.hash.slice(1) : galleryAnchors.flow
      const initial = previous ?? newLab(galleryView())
      replaceAnchor(labLink(initial))
      setRequest({ initial, returnTo, resumed:!!previous, play:!previous })
    }}><Blend size={17} aria-hidden="true" />创作实验<ArrowUpRight size={14} aria-hidden="true" /></button>
    {request && createPortal(<dialog className="flow-lab" ref={modal} aria-label="Vector Bloom 创作实验"
      onCancel={event => { if (event.target === event.currentTarget) { event.preventDefault(); close() } }}
      onPointerDown={e => e.stopPropagation()} onPointerUp={e => e.stopPropagation()}
      onKeyDown={e => e.stopPropagation()}>
      {Lab ? <Lab key={labLink(request.initial)} {...request} snapshot={snapshot} close={close} galleryView={galleryView} /> : <div className="lab-wait">
        <span role="status">{failed ? '实验暂时无法载入，关闭后可以重试。' : '正在准备光场实验…'}</span>
        <button type="button" aria-label="关闭创作实验" onClick={() => close()}><X /></button>
      </div>}
    </dialog>, document.body)}
  </>
}
