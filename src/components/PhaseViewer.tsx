import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCcw, X } from 'lucide-react'
import type { mountPhaseViewer } from '../lib/phaseViewer'
import { phaseViews, sculptureTitles, type PhaseAngle, type Sculpture } from '../data/exhibits'
import { palettes, usePalette } from '../hooks/usePalette'

type Viewer = Awaited<ReturnType<typeof mountPhaseViewer>>

type Props = { initialAngle: PhaseAngle; onClose: () => void; work?: Sculpture }

export default function PhaseViewer({ initialAngle, onClose, work = 'phase' }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const viewer = useRef<Viewer | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading')
  const [side, setSide] = useState(initialAngle === 'side')
  const [aperture, setAperture] = useState(50)
  const { palette, setPalette } = usePalette()
  const initialPalette = useRef(palette)
  const still = phaseViews(palette, work)[side ? 1 : 0]

  useEffect(() => {
    const element = dialog.current
    if (!element || !host.current) return
    element.showModal()
    const target = host.current
    const pending = new AbortController()
    let unavailable = false
    function fallback() {
      if (pending.signal.aborted) return
      unavailable = true
      viewer.current = null
      setStatus('fallback')
    }
    async function loadModel() {
      try {
        const { mountPhaseViewer } = await import('../lib/phaseViewer')
        if (pending.signal.aborted) return
        const mounted = await mountPhaseViewer(target, pending.signal, initialPalette.current, initialAngle, { work, onContextLost: fallback })
        if (pending.signal.aborted || unavailable) { mounted.dispose(); return }
        viewer.current = mounted
        setStatus('ready')
      } catch {
        fallback()
      }
    }
    void loadModel()
    return () => {
      pending.abort()
      viewer.current?.dispose()
      viewer.current = null
    }
  }, [initialAngle, work])

  useEffect(() => {
    const current = viewer.current
    if (status !== 'ready' || !current) return
    const pending = new AbortController()
    void current.setPalette(palette, pending.signal).catch(() => {
      if (pending.signal.aborted) return
      current.dispose()
      viewer.current = null
      setStatus('fallback')
    })
    return () => pending.abort()
  }, [palette, status])

  function turn(step: number) {
    if (viewer.current) viewer.current.turn(step)
    else if (status === 'fallback') setSide(value => !value)
  }

  function pose(next: PhaseAngle) {
    viewer.current?.setAngle(next)
    viewer.current?.reset()
    setSide(next === 'side')
  }

  return <dialog className="phase-dialog" ref={dialog} aria-labelledby="phase-dialog-title" onClose={onClose}
    onKeyDown={event => {
      if (event.target instanceof HTMLInputElement || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
      event.preventDefault()
      turn(event.key === 'ArrowRight' ? 1 : -1)
    }}>
    <header><h2 id="phase-dialog-title">{sculptureTitles[work]} <span>三维雕塑</span></h2>
      <div className="phase-colors" role="group" aria-label="切换全站主题">
        {palettes.map(item => <button type="button" key={item.id} title={item.name} data-tone={item.id} aria-label={item.name}
          aria-pressed={palette === item.id} onClick={() => setPalette(item.id)}><i className="header-swatch" /></button>)}
      </div>
      <button type="button" aria-label="关闭三维展台" onClick={() => dialog.current?.close()}><X size={20} /></button>
    </header>
    <div className="phase-canvas" ref={host} data-state={status}>
      {status !== 'ready' && <img src={still.src} alt={still.alt} />}
    </div>
    <div className="phase-settings">
      <div className="phase-angles" role="group" aria-label="雕塑视角">
        {phaseViews(palette, work).map(view => <button type="button" key={view.id} disabled={status === 'loading'}
          onClick={() => pose(view.id)}>{view.title}</button>)}
      </div>
      {work === 'iris' && status === 'ready' && <label className="phase-aperture">层间距
        <input type="range" min={0} max={100} value={aperture} aria-valuetext={aperture + '%'}
          onChange={e => { setAperture(e.target.valueAsNumber); viewer.current?.setAperture(e.target.valueAsNumber) }} />
        <output>{aperture}%</output></label>}
    </div>
    <footer><p role="status">{status === 'ready' ? '拖动旋转 · 滚轮或双指缩放' : status === 'loading' ? '正在载入三维模型…' : '当前设备使用渲染图，可切换视角。'}</p>
      <div className="phase-controls"><button type="button" aria-label="向左旋转" disabled={status === 'loading'} onClick={() => turn(-1)}><ArrowLeft size={18} /></button>
      <button type="button" aria-label="复位视角" disabled={status === 'loading'} onClick={() => { pose(initialAngle); setAperture(50); viewer.current?.setAperture(50) }}><RotateCcw size={17} /></button>
      <button type="button" aria-label="向右旋转" disabled={status === 'loading'} onClick={() => turn(1)}><ArrowRight size={18} /></button></div>
    </footer>
  </dialog>
}
