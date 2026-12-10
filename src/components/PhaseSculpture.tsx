import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Orbit, Pause, Play } from 'lucide-react'
import PhaseViewer from './PhaseViewer'
import { phaseViews, type PhaseAngle } from '../data/exhibits'
import { usePalette } from '../hooks/usePalette'
import type { mountPhasePreview } from '../lib/phaseViewer'
import { observeArtworkExposure } from '../lib/artworkExposure'

type Preview = Awaited<ReturnType<typeof mountPhasePreview>>
type PreviewState = 'poster' | 'loading' | 'ready' | 'fallback'
const motionPreference = '(prefers-reduced-motion: reduce)'
const dataPreference = '(prefers-reduced-data: reduce)'

interface NetworkConnection extends EventTarget {
  saveData?: boolean
  effectiveType?: string
}

function connection() {
  return (navigator as Navigator & { connection?: NetworkConnection }).connection
}

function wantsLightweightPreview() {
  const network = connection()
  return !!network?.saveData || ['slow-2g', '2g', '3g'].includes(network?.effectiveType ?? '') ||
    window.matchMedia(dataPreference).matches
}

function observeDataPreference(update: () => void) {
  const network = connection()
  const media = window.matchMedia(dataPreference)
  network?.addEventListener?.('change', update)
  media.addEventListener('change', update)
  return () => {
    network?.removeEventListener?.('change', update)
    media.removeEventListener('change', update)
  }
}

export default function PhaseSculpture() {
  const art = useRef<HTMLButtonElement>(null)
  const surface = useRef<HTMLSpanElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const controller = useRef<Preview | null>(null)
  const exposed = useRef(true)
  const [angle, setAngle] = useState<PhaseAngle>('front')
  const [exploring, setExploring] = useState(false)
  const [visited, setVisited] = useState(false)
  const [reduced, setReduced] = useState(() => window.matchMedia(motionPreference).matches)
  const [manualMotion, setManualMotion] = useState<boolean | null>(null)
  const [loadOnLimitedData, setLoadOnLimitedData] = useState(false)
  const limited = useSyncExternalStore(observeDataPreference, wantsLightweightPreview, () => false)
  const [status, setStatus] = useState<PreviewState>('poster')
  const { palette } = usePalette()
  const views = phaseViews(palette)
  const view = views[angle === 'front' ? 0 : 1]
  const posterOnly = limited && !loadOnLimitedData
  const motion = !posterOnly && (manualMotion ?? !reduced)
  const enabled = visited && !posterOnly && (!reduced || manualMotion !== null)
  const current = useRef({ angle, palette, motion, exploring })

  useEffect(() => {
    const media = window.matchMedia(motionPreference)
    const change = () => {
      setReduced(media.matches)
      setManualMotion(null)
      if (media.matches) setStatus('poster')
    }
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])

  useEffect(() => {
    const target = art.current
    if (!target) return
    // A direct gallery link should not fetch or compile a second artwork off screen.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setVisited(true)
      observer.disconnect()
    })
    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    current.current = { angle, palette, motion, exploring }
  }, [angle, palette, motion, exploring])

  useEffect(() => {
    if (!surface.current) return
    return observeArtworkExposure(surface.current, value => {
      exposed.current = value
      controller.current?.setActive(value && !current.current.exploring)
    })
  }, [])

  useEffect(() => {
    const target = art.current
    const host = surface.current
    if (!enabled || !target || !host) return
    const pending = new AbortController()
    let unavailable = false
    const fallback = () => {
      if (pending.signal.aborted) return
      unavailable = true
      controller.current?.dispose()
      controller.current = null
      setStatus('fallback')
    }
    async function start(surfaceElement: HTMLElement, inputTarget: HTMLElement) {
      const { mountPhasePreview } = await import('../lib/phaseViewer')
      if (pending.signal.aborted) return
      setStatus('loading')
      const settings = current.current
      const mounted = await mountPhasePreview(surfaceElement, pending.signal, settings.palette, settings.angle, {
        inputTarget, motion: settings.motion, active: exposed.current && !settings.exploring, onContextLost: fallback,
      })
      if (pending.signal.aborted || unavailable) { mounted.dispose(); return }
      controller.current = mounted
      setStatus('ready')
    }
    void start(host, target).catch(fallback)
    return () => {
      pending.abort()
      controller.current?.dispose()
      controller.current = null
    }
  }, [enabled])

  useEffect(() => { controller.current?.setAngle(angle) }, [angle, status])
  useEffect(() => { controller.current?.setMotion(motion) }, [motion, status])
  useEffect(() => { controller.current?.setActive(exposed.current && !exploring) }, [exploring, status])
  useEffect(() => {
    const preview = controller.current
    if (!preview || status !== 'ready') return
    const pending = new AbortController()
    void preview.setPalette(palette, pending.signal).catch(() => {
      if (pending.signal.aborted) return
      preview.dispose()
      controller.current = null
      setStatus('fallback')
    })
    return () => pending.abort()
  }, [palette, status])

  const state = enabled ? status : 'poster'
  const motionLabel = posterOnly ? '加载并播放三维雕塑' : motion ? '暂停转动' : '播放转动'
  return (
    <figure className="phase-study">
      <button ref={art} type="button" className="phase-art" data-state={state} tabIndex={-1}
        aria-haspopup="dialog" aria-label="在三维展台中查看 Phase Form" onClick={() => setExploring(true)}>
        <span className="phase-aura" aria-hidden="true" />
        <img className="phase-cover" src={view.src} width={view.width} height={view.height} alt={view.alt} fetchPriority="high" />
        <span ref={surface} className="phase-preview-surface" aria-hidden="true" />
      </button>
      <figcaption className="phase-caption">
        <div className="phase-label">
          <strong>Phase Form</strong>
          <span>{state === 'ready' ? <><span className="phase-mouse-hint">移动鼠标调光</span><span className="phase-touch-hint">动态雕塑</span></> : posterOnly ? '静帧预览' : '抽象雕塑'}</span>
        </div>
        <div className="phase-angles" role="group" aria-label="雕塑视角">
          {views.map(study => <button type="button" key={study.id} aria-pressed={angle === study.id}
            onClick={() => setAngle(study.id)}>{study.title}</button>)}
        </div>
        {state !== 'fallback' && <button className="phase-motion" type="button"
          aria-label={motionLabel} title={motionLabel}
          onClick={() => { if (posterOnly) setLoadOnLimitedData(true); setManualMotion(!motion) }}>
          {motion ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
        </button>}
        <button ref={opener} className="phase-enter" type="button" aria-haspopup="dialog" onClick={() => setExploring(true)}>
          <Orbit size={17} aria-hidden="true" />{posterOnly ? '加载 3D' : '进入 3D'}
        </button>
      </figcaption>
      {exploring && <PhaseViewer initialAngle={angle} onClose={() => {
        setExploring(false)
        opener.current?.focus({ preventScroll: true })
      }} />}
    </figure>
  )
}
