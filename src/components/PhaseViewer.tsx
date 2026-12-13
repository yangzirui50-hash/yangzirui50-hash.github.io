import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, ArrowRight, Orbit, Pause, RotateCcw, X } from 'lucide-react'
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
  const [poseId, setPoseId] = useState<PhaseAngle | 'free'>(initialAngle)
  const [orbit, setOrbit] = useState(false)
  const [aperture, setAperture] = useState(50)
  const { palette, setPalette } = usePalette()
  const [load, setLoad] = useState({ palette, angle: initialAngle, aperture: 50 })
  const angle = poseId === 'free' ? load.angle : poseId
  const still = phaseViews(palette, work)[angle === 'side' ? 1 : 0]

  useEffect(() => {
    const element = dialog.current
    if (!element || !host.current) return
    if (!element.open) element.showModal()
    const target = host.current
    const pending = new AbortController()
    function fallback() {
      if (pending.signal.aborted) return
      pending.abort()
      viewer.current = null
      setStatus('fallback')
    }
    const timer = window.setTimeout(fallback, 22_000)
    async function loadModel() {
      try {
        const { mountPhaseViewer } = await import('../lib/phaseViewer')
        if (pending.signal.aborted) return
        const mounted = await mountPhaseViewer(target, pending.signal, load.palette, load.angle, {
          work, onContextLost: fallback,
          onInteract() { setOrbit(false); setPoseId('free') },
        })
        if (pending.signal.aborted) { mounted.dispose(); return }
        viewer.current = mounted
        if (load.aperture !== 50) mounted.setAperture(load.aperture)
        setStatus('ready')
      } catch {
        fallback()
      } finally {
        window.clearTimeout(timer)
      }
    }
    void loadModel()
    return () => {
      window.clearTimeout(timer)
      pending.abort()
      viewer.current?.dispose()
      viewer.current = null
    }
  }, [load, work])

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
    else if (status === 'fallback') pose(angle === 'side' ? 'front' : 'side')
  }

  function pose(next: PhaseAngle) {
    viewer.current?.setAngle(next)
    setOrbit(false)
    setPoseId(next)
  }

  function retry() {
    dialog.current?.querySelector<HTMLButtonElement>('header > button')?.focus({ preventScroll:true })
    setOrbit(false)
    setPoseId(angle)
    setStatus('loading')
    setLoad({ palette, angle, aperture })
  }

  function toggleOrbit() {
    viewer.current?.setMotion(!orbit)
    setOrbit(!orbit)
    setPoseId('free')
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
          aria-pressed={(status === 'ready' ? poseId : angle) === view.id} onClick={() => pose(view.id)}>{view.title}</button>)}
      </div>
      {work === 'iris' && status === 'ready' && <label className="phase-aperture">层间距
        <input type="range" className="art-range" min={0} max={100} value={aperture} aria-valuetext={aperture + '%'}
          style={{ '--level':aperture + '%' } as CSSProperties}
          onChange={e => { setAperture(e.target.valueAsNumber); viewer.current?.setAperture(e.target.valueAsNumber) }} />
        <output>{aperture}%</output></label>}
    </div>
    <footer><p role="status">{status === 'ready' ? (orbit ? '自动环绕中，拖动即可接管' : '拖动旋转 · 滚轮或双指缩放') : status === 'loading' ? '正在载入三维模型…' : '三维暂不可用，可切换渲染图视角。'}</p>
      {status === 'fallback' && <button className="phase-retry" type="button" onClick={retry}><RotateCcw size={15} />重试 3D</button>}
      {status === 'ready' && <div className="phase-controls">
      <button type="button" className="phase-orbit" onClick={toggleOrbit} aria-pressed={orbit} aria-label={orbit ? '暂停环绕' : '自动环绕'} title={orbit ? '暂停环绕' : '自动环绕'}>
        {orbit ? <Pause size={17} /> : <Orbit size={18} />}<span>{orbit ? '暂停' : '环绕'}</span>
      </button>
      <button type="button" aria-label="向左旋转" onClick={() => turn(-1)}><ArrowLeft size={18} /></button>
      <button type="button" aria-label="复位视角" onClick={() => { pose(initialAngle); setAperture(50); viewer.current?.setAperture(50) }}><RotateCcw size={17} /></button>
      <button type="button" aria-label="向右旋转" onClick={() => turn(1)}><ArrowRight size={18} /></button></div>}
    </footer>
  </dialog>
}
