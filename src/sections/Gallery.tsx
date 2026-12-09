import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { ArrowRight, ArrowUpRight, Box, ChevronLeft, ChevronRight, Columns2, Expand, Grid2X2, Minus, Orbit, Plus, X } from 'lucide-react'
import { getExhibits } from '../data/exhibits'
import { usePalette } from '../hooks/usePalette'
import type { Exhibit, ExhibitId } from '../data/exhibits'
import { artworks } from '../data/portfolio'
import FlowExhibit from './FlowExhibit'
import PhaseViewer from '../components/PhaseViewer'
import './Gallery.css'

const flatByDefault = '(prefers-reduced-motion: reduce), (max-width: 640px)'
const number = (value: number) => String(value).padStart(2, '0')

function exhibitAtLocation(): ExhibitId {
  if (window.location.hash === '#gallery-phase') return 'phase'
  if (window.location.hash === '#gallery-mtg') return 'mtg'
  return 'flow'
}

export default function Gallery() {
  const { palette } = usePalette()
  const exhibits = getExhibits(palette)
  const [id, setId] = useState<ExhibitId>(exhibitAtLocation)
  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === '#gallery' || window.location.hash.startsWith('#gallery-')) setId(exhibitAtLocation())
    }
    window.addEventListener('hashchange', syncHash)
    return () => window.removeEventListener('hashchange', syncHash)
  }, [])

  function selectExhibit(next: ExhibitId) {
    setId(next)
    window.history.replaceState(window.history.state, '', `#gallery-${next}`)
  }

  return (
    <section id="gallery" className="visual-gallery chapter" aria-labelledby="gallery-heading">
      <span className="vg-anchor" id="gallery-flow" aria-hidden="true" />
      <span className="vg-anchor" id="gallery-mtg" aria-hidden="true" />
      <span className="vg-anchor" id="gallery-phase" aria-hidden="true" />
      <header className="section-header vg-heading">
        <h2 id="gallery-heading">Visual Gallery</h2>
        <p>视觉画廊</p>
      </header>
      <div className="vg-workspace">
        <div className="vg-index" role="group" aria-label="选择画廊作品">
          {Object.values(exhibits).map(entry => (
            <button key={entry.id} type="button" aria-pressed={id === entry.id} onClick={() => selectExhibit(entry.id)}>
              <img src={entry.thumbnail} alt="" loading="lazy" />
              <span>{entry.title}</span>
              <ArrowRight className="vg-choice-arrow" size={14} aria-hidden="true" />
            </button>
          ))}
        </div>
        {id === 'flow' ? <FlowExhibit /> : <ExhibitViewer key={id} exhibit={exhibits[id]} />}
      </div>
      {artworks.length > 0 && (
        <div className="vg-artworks">
          {artworks.map(art => (
            <figure key={art.id}>
              <a href={art.src} aria-label={`查看${art.title}原图`}><img src={art.src} alt={art.alt} loading="lazy" /></a>
              <figcaption><Grid2X2 size={14} aria-hidden="true" /> {art.title} / {art.year}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  )
}

function ExhibitViewer({ exhibit }: { exhibit: Exhibit }) {
  const [selected, setSelected] = useState(0)
  const [stacked, setStacked] = useState(() => !window.matchMedia(flatByDefault).matches)
  const [zoomed, setZoomed] = useState(false)
  const [compare, setCompare] = useState(false)
  const [split, setSplit] = useState(50)
  const inspector = useRef<HTMLDialogElement>(null)
  const openButton = useRef<HTMLButtonElement>(null)
  const sculptureButton = useRef<HTMLButtonElement>(null)
  const [exploring, setExploring] = useState(false)
  const tabList = useRef<HTMLDivElement>(null)
  const imageViewport = useRef<HTMLDivElement>(null)
  const swipe = useRef<{ id: number; x: number; y: number; vertical: boolean } | null>(null)
  const suppressTap = useRef(false)
  const { views } = exhibit
  const view = views[selected]
  const isArt = exhibit.id === 'phase'
  const offsetView = (index: number, step: number) => (index + step + views.length) % views.length

  useEffect(() => {
    const media = window.matchMedia(flatByDefault)
    const onChange = (event: MediaQueryListEvent) => setStacked(!event.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  function chooseView(index: number) {
    setSelected(index)
    setCompare(false)
    setZoomed(false)
    imageViewport.current?.scrollTo(0, 0)
  }

  function handleTabKeys(event: KeyboardEvent<HTMLDivElement>) {
    const destinations: Record<string, number> = {
      ArrowLeft: offsetView(selected, -1),
      ArrowRight: offsetView(selected, 1),
      Home: 0,
      End: views.length - 1,
    }
    const index = destinations[event.key]
    if (index === undefined) return
    event.preventDefault()
    chooseView(index)
    tabList.current?.querySelectorAll<HTMLButtonElement>('button')[index]?.focus()
  }

  function handleViewerKeys(event: KeyboardEvent<HTMLDialogElement>) {
    if (zoomed || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    chooseView(offsetView(selected, event.key === 'ArrowRight' ? 1 : -1))
  }

  function movePreview(event: PointerEvent<HTMLButtonElement>) {
    const start = swipe.current
    if (start && event.pointerId === start.id) {
      const dx = Math.abs(event.clientX - start.x)
      const dy = Math.abs(event.clientY - start.y)
      if (dy > 12 && dy > dx * 1.2) start.vertical = true
      if (Math.max(dx, dy) > 12) suppressTap.current = true
      return
    }
    if (isArt || !stacked || event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const target = event.currentTarget
    const bounds = target.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width - 0.5
    const y = (event.clientY - bounds.top) / bounds.height - 0.5
    target.style.setProperty('--vg-tilt-x', `${-y * 5}deg`)
    target.style.setProperty('--vg-tilt-y', `${x * 8}deg`)
  }

  function resetTilt(event: PointerEvent<HTMLButtonElement>) {
    event.currentTarget.style.removeProperty('--vg-tilt-x')
    event.currentTarget.style.removeProperty('--vg-tilt-y')
  }

  function startSwipe(event: PointerEvent<HTMLButtonElement>) {
    suppressTap.current = !event.isPrimary
    swipe.current = event.pointerType === 'touch' && event.isPrimary
      ? { id: event.pointerId, x: event.clientX, y: event.clientY, vertical: false }
      : null
  }

  function finishSwipe(event: PointerEvent<HTMLButtonElement>) {
    const start = swipe.current
    if (!start || start.id !== event.pointerId) return
    swipe.current = null
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (!start.vertical && Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      suppressTap.current = true
      chooseView(offsetView(selected, dx < 0 ? 1 : -1))
    }
  }

  return (
    <>
      <div className="vg-exhibit" data-exhibit={exhibit.id}>
        <div className="vg-tabs" ref={tabList} role="tablist" aria-label={`${exhibit.title} 视图`} onKeyDown={handleTabKeys}>
          {views.map((entry, index) => (
            <button
              key={entry.id}
              type="button" role="tab" aria-selected={selected === index}
              aria-controls="exhibit-panel" id={`vault-tab-${entry.id}`} tabIndex={selected === index ? 0 : -1}
              onClick={() => chooseView(index)}
            >
              <img src={entry.src} alt="" width={64} height={40} loading="lazy" />
              <span className="vg-tab-title">{entry.title}</span>
              <span className="vg-tab-number" aria-hidden="true">{number(index + 1)}</span>
            </button>
          ))}
        </div>
        <div className="vg-panel" role="tabpanel" id="exhibit-panel" aria-labelledby={`vault-tab-${view.id}`}>
          <div className="vg-story">
            <span className="vg-medium">{exhibit.medium}</span>
            <h3>{exhibit.title}</h3>
            <p className="vg-subtitle">{exhibit.subtitle}</p>
            <div className="vg-note" key={view.id}>
              <h4>{view.title}</h4>
              <p>{view.description}</p>
            </div>
            {isArt ? (
              <button className="vg-project-link" type="button" ref={sculptureButton} aria-haspopup="dialog" onClick={() => setExploring(true)}>
                <Orbit size={16} aria-hidden="true" /> 进入三维展台
              </button>
            ) : (
              <a className="vg-project-link" href={exhibit.link}>{exhibit.linkLabel} <ArrowUpRight size={16} aria-hidden="true" /></a>
            )}
          </div>
          <div className="vg-stage" data-stacked={!isArt && stacked} data-compare={compare}>
            {isArt ? (
              <button className="vg-mode" type="button" aria-pressed={compare} onClick={() => setCompare(!compare)}>
                <Columns2 size={14} aria-hidden="true" /> 视角对照
              </button>
            ) : (
              <button className="vg-mode" type="button" aria-pressed={stacked} onClick={() => setStacked(!stacked)}>
                <Box size={14} strokeWidth={1.5} aria-hidden="true" /> 立体视图
              </button>
            )}
            <button
              className="vg-open"
              type="button"
              ref={openButton}
              aria-label={`放大查看${view.title}`}
              aria-haspopup="dialog"
              onClick={event => {
                if (event.detail === 0 || !suppressTap.current) inspector.current?.showModal()
              }}
              onPointerDown={startSwipe}
              onPointerMove={movePreview}
              onPointerUp={finishSwipe}
              onPointerCancel={() => { swipe.current = null; suppressTap.current = true }}
              onPointerLeave={resetTilt}
            >
              <span className="vg-stack">
                <span className="vg-sheet-back" aria-hidden="true">
                  {!isArt && <img src={views[offsetView(selected, -1)].src} alt="" loading="lazy" />}
                </span>
                <span className="vg-sheet-middle" aria-hidden="true">
                  {!isArt && <img src={views[offsetView(selected, 1)].src} alt="" loading="lazy" />}
                </span>
                <span className="vg-sheet-front">
                  <img
                    key={view.src}
                    src={view.src} alt={view.alt} width={view.width} height={view.height}
                    loading="lazy" decoding="async"
                  />
                  {compare && (
                    <>
                      <span className="vg-compare-image" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
                        <img src={views[offsetView(selected, 1)].src} alt={views[offsetView(selected, 1)].alt} loading="lazy" />
                      </span>
                      <span className="vg-divider" style={{ left: `${split}%` }} aria-hidden="true" />
                    </>
                  )}
                </span>
              </span>
              <span className="vg-expand"><Expand size={15} aria-hidden="true" /> 放大查看</span>
            </button>
            {compare && (
              <label className="vg-split-control">
                <span>{views[offsetView(selected, 1)].title}</span>
                <input type="range" min="0" max="100" value={split} aria-label="两种视角的分界位置"
                  aria-valuetext={`${views[offsetView(selected, 1)].title}占 ${split}%`}
                  onChange={event => setSplit(Number(event.target.value))} />
                <span>{view.title}</span>
              </label>
            )}
          </div>
        </div>
      </div>
      <dialog
        className="vg-dialog" ref={inspector} aria-labelledby="vg-dialog-title"
        onKeyDown={handleViewerKeys}
        onClose={() => { setZoomed(false); openButton.current?.focus({ preventScroll: true }) }}
        onClick={event => {
          if (event.target === inspector.current) {
            const rect = event.currentTarget.getBoundingClientRect()
            if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) inspector.current?.close()
          }
        }}
      >
        <div className="vg-dialog-header">
          <h3 id="vg-dialog-title" aria-live="polite">{exhibit.title} <span>/ {view.title}</span></h3>
          <button type="button" aria-label="关闭大图" onClick={() => inspector.current?.close()}><X size={21} aria-hidden="true" /></button>
        </div>
        <div className="vg-dialog-viewport" ref={imageViewport} data-zoomed={zoomed} tabIndex={zoomed ? 0 : -1}
          role="region" aria-label={zoomed ? '原尺寸图片，可滚动查看' : '作品大图'}>
          <img src={view.src} alt={view.alt} width={view.width} height={view.height} loading="lazy" />
        </div>
        <div className="vg-dialog-controls">
          <button type="button" className="vg-zoom" aria-pressed={zoomed} onClick={() => setZoomed(!zoomed)}>
            {zoomed ? <Minus size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
            {zoomed ? '适应窗口' : '原尺寸'}
          </button>
          <div className="vg-pagination">
            <button type="button" aria-label="上一视图" onClick={() => chooseView(offsetView(selected, -1))}><ChevronLeft size={19} aria-hidden="true" /></button>
            <span>{number(selected + 1)} / {number(views.length)}</span>
            <button type="button" aria-label="下一视图" onClick={() => chooseView(offsetView(selected, 1))}><ChevronRight size={19} aria-hidden="true" /></button>
          </div>
        </div>
      </dialog>
      {exploring && <PhaseViewer initialAngle={view.id === 'side' ? 'side' : 'front'} onClose={() => {
        setExploring(false)
        sculptureButton.current?.focus({ preventScroll: true })
      }} />}
    </>
  )
}
