import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Box, Pause, Play } from 'lucide-react'
import PhaseViewer from './PhaseViewer'
import { phaseViews, sculptureTitles, type Sculpture } from '../data/exhibits'
import { usePalette } from '../hooks/usePalette'
import type { mountPhasePreview } from '../lib/phaseViewer'
import { observeArtworkExposure } from '../lib/artworkExposure'
import { useShowcaseAnchor } from '../hooks/useShowcaseAnchor'

type Preview = Awaited<ReturnType<typeof mountPhasePreview>>
type PreviewState = 'poster' | 'loading' | 'ready' | 'fallback'
const motionPreference = '(prefers-reduced-motion: reduce)'
const dataPreference = '(prefers-reduced-data: reduce)'
const sculptures = { iris: 'iris-loop', phase: 'phase-form' }

interface NetworkConnection extends EventTarget {
  saveData?: boolean
  effectiveType?: string
}

function connection() {
  return (navigator as Navigator & { connection?: NetworkConnection }).connection
}

function previewBudget() {
  const network = connection()
  if (network?.saveData || ['slow-2g', '2g'].includes(network?.effectiveType ?? '') ||
    window.matchMedia(dataPreference).matches) return 'poster'
  return network?.effectiveType === '3g' ? 'procedural' : 'full'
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
  const [work, select] = useShowcaseAnchor<Sculpture>('top', sculptures, 'iris')
  const art = useRef<HTMLButtonElement>(null)
  const surface = useRef<HTMLSpanElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const controller = useRef<Preview | null>(null)
  const exposed = useRef(true)
  const angle = 'front' as const
  const [exploring, setExploring] = useState(false)
  const [visited, setVisited] = useState(false)
  const [reduced, setReduced] = useState(() => window.matchMedia(motionPreference).matches)
  const [manualMotion, setManualMotion] = useState<boolean | null>(null)
  const [loadOnLimitedData, setLoadOnLimitedData] = useState(false)
  const budget = useSyncExternalStore(observeDataPreference, previewBudget, () => 'poster')
  const [status, setStatus] = useState<PreviewState>('poster')
  const { palette } = usePalette()
  const view = phaseViews(palette, work)[0]
  const posterOnly = (budget === 'poster' || (budget === 'procedural' && work === 'phase')) && !loadOnLimitedData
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
    const host = surface.current
    if (!target || !host) return
    // Leave the first paint to the responsive poster. Creating WebGL while
    // the GPU is rasterizing a cold page can block the first scroll.
    const earliest = performance.now() + 1200
    let start = 0
    let inView = false
    function startWhenSettled() {
      window.clearTimeout(start)
      if (!inView || !exposed.current) return
      start = window.setTimeout(() => {
        inView = false
        setVisited(true)
        observer.disconnect()
      }, Math.max(100, earliest - performance.now()))
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .4
      startWhenSettled()
    }, { threshold:.4 })
    observer.observe(target)
    const stop = observeArtworkExposure(host, (visible, scrolling) => {
      exposed.current = visible && !scrolling
      controller.current?.setActive(exposed.current && !current.current.exploring)
      startWhenSettled()
    })
    return () => {
      stop()
      observer.disconnect()
      window.clearTimeout(start)
    }
  }, [])

  useEffect(() => {
    current.current = { angle, palette, motion, exploring }
  }, [angle, palette, motion, exploring])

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
        work, inputTarget, motion: settings.motion, active: exposed.current && !settings.exploring, onContextLost: fallback,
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
  }, [enabled, work])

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
    <figure className="phase-study" data-work={work} data-moving={motion && !exploring && state !== 'fallback'}>
      <span className="sculpture-anchor" id={sculptures.iris} aria-hidden="true" />
      <span className="sculpture-anchor" id={sculptures.phase} aria-hidden="true" />
      <button ref={art} type="button" className="phase-art" data-state={state} tabIndex={-1}
        title={state === 'ready' ? '移动鼠标调光，点击进入三维展台' : '打开三维展台'}
        aria-haspopup="dialog" aria-label={'在三维展台中查看 ' + sculptureTitles[work]} onClick={() => setExploring(true)}>
        <span className="phase-aura" aria-hidden="true" />
        <img className="phase-cover" src={view.src} width={view.width} height={view.height} alt={view.alt} fetchPriority="high"
          srcSet={work === 'iris' ? '/media/iris-' + palette + '-front-small.webp 704w, ' + view.src + ' 1320w' : undefined}
          sizes={work === 'iris' ? '(max-width:720px) min(79vw,440px), min(43vw,700px)' : undefined} />
        <span ref={surface} className="phase-preview-surface" aria-hidden="true" />
      </button>
      <figcaption className="phase-caption">
        <div className="phase-choices" role="group" aria-label="切换雕塑">
          {(['iris', 'phase'] as const).map(id => <button type="button" key={id} aria-pressed={work === id}
            onClick={() => { if (id !== work) { setStatus('poster'); select(id, 'manual') } }}>{sculptureTitles[id]}</button>)}
        </div>
        {state !== 'fallback' && <button className="phase-motion" type="button"
          aria-label={motionLabel} title={motionLabel}
          onClick={() => { if (posterOnly) setLoadOnLimitedData(true); setManualMotion(!motion) }}>
          {motion ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
        </button>}
        <button ref={opener} className="phase-enter" type="button" aria-haspopup="dialog" onClick={() => setExploring(true)}>
          <Box size={16} strokeWidth={1.7} aria-hidden="true" />{posterOnly ? '加载 3D' : '进入 3D'}
        </button>
      </figcaption>
      {exploring && <PhaseViewer work={work} initialAngle={angle} onClose={() => {
        setExploring(false)
        opener.current?.focus({ preventScroll: true })
      }} />}
    </figure>
  )
}
