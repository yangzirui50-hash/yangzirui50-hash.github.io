import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCcw, X } from 'lucide-react'
import type { mountPhaseViewer } from '../lib/phaseViewer'
import { phaseViews, type PhaseAngle } from '../data/exhibits'
import { usePalette } from '../hooks/usePalette'

type Viewer = Awaited<ReturnType<typeof mountPhaseViewer>>

export default function PhaseViewer({ initialAngle, onClose }: { initialAngle: PhaseAngle; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const viewer = useRef<Viewer | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading')
  const [side, setSide] = useState(initialAngle === 'side')
  const { palette } = usePalette()
  const initialPalette = useRef(palette)
  const still = phaseViews(palette)[side ? 1 : 0]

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
        const mounted = await mountPhaseViewer(target, pending.signal, initialPalette.current, initialAngle, { onContextLost: fallback })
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
  }, [initialAngle])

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

  return <dialog className="phase-dialog" ref={dialog} aria-labelledby="phase-dialog-title" onClose={onClose}
    onKeyDown={event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
      event.preventDefault()
      turn(event.key === 'ArrowRight' ? 1 : -1)
    }}>
    <header><h2 id="phase-dialog-title">Phase Form <span>/ 三维雕塑</span></h2>
      <button type="button" aria-label="关闭三维展台" onClick={() => dialog.current?.close()}><X size={20} /></button>
    </header>
    <div className="phase-canvas" ref={host} data-state={status}>
      {status !== 'ready' && <img src={still.src} alt={still.alt} />}
    </div>
    <footer><p role="status">{status === 'ready' ? '拖动旋转 · 滚轮或双指缩放' : status === 'loading' ? '正在载入三维模型…' : '当前设备使用渲染图，左右按钮可切换视角。'}</p>
      <div className="phase-controls"><button type="button" aria-label="向左旋转" disabled={status === 'loading'} onClick={() => turn(-1)}><ArrowLeft size={18} /></button>
      <button type="button" aria-label="复位视角" disabled={status === 'loading'} onClick={() => { viewer.current?.reset(); setSide(initialAngle === 'side') }}><RotateCcw size={17} /></button>
      <button type="button" aria-label="向右旋转" disabled={status === 'loading'} onClick={() => turn(1)}><ArrowRight size={18} /></button></div>
    </footer>
  </dialog>
}
