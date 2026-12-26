import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronDown, Play, Repeat2, X } from 'lucide-react'
import ShareLink from './ShareLink'
import { observeArtworkExposure } from '../lib/artworkExposure'
import { previewBudget } from '../lib/previewBudget'
import './ShowcaseCarousel.css'

const dwell = 8000
const reducedMotion = '(prefers-reduced-motion: reduce)'
const ownsGesture = 'button,a,input,select,textarea,label,summary,canvas,video,dialog,[data-swipe-zone],[role="tab"],[role="slider"],[contenteditable="true"]'

type ChangeReason = 'auto' | 'manual'
type Item<Id extends string> = { id: Id; label: string; thumbnail?: string; autoplay?: boolean }
type Props<Id extends string> = {
  items: readonly Item<Id>[]
  activeId: Id
  onChange: (id: Id, reason: ChangeReason | 'resume') => void
  ariaLabel: string
  heading?: ReactNode
  deepLinkVersion?: number
  getShareHash?: (id: Id) => string
  shareLabel?: string
  mobileReveal?: boolean
  nextImages?: readonly string[]
  children: ReactNode
  className?: string
}

// Keep only the outgoing appearance. Its React tree, event handlers and artwork
// loops can unmount immediately, even while its last frame is sliding away.
function lastFrame(slide: HTMLElement) {
  const snapshot = slide.cloneNode(true) as HTMLElement
  snapshot.className = 'showcase-snapshot'
  const originals = slide.querySelectorAll('canvas')
  snapshot.querySelectorAll('canvas').forEach((copy, i) => {
    const source = originals[i]
    if (source.width && source.height) copy.getContext('2d')?.drawImage(source, 0, 0)
  })
  snapshot.querySelectorAll('dialog,video,audio,iframe').forEach(node => node.remove())
  snapshot.querySelectorAll('[id],[name]').forEach(node => {
    node.removeAttribute('id')
    node.removeAttribute('name')
  })
  return snapshot
}

export default function ShowcaseCarousel<Id extends string>({
  items, activeId, onChange, ariaLabel, heading, deepLinkVersion = 0, getShareHash, shareLabel, children, className = '',
  mobileReveal, nextImages,
}: Props<Id>) {
  const stage = useRef<HTMLDivElement>(null)
  const slide = useRef<HTMLDivElement>(null)
  const ghost = useRef<HTMLDivElement>(null)
  const seam = useRef<HTMLSpanElement>(null)
  const prepared = useRef<readonly string[] | undefined>(undefined)
  const directory = useRef<HTMLDivElement>(null)
  const picker = useRef<HTMLDialogElement>(null)
  const pickerButton = useRef<HTMLButtonElement>(null)
  const stageId = useId()
  const pickerId = useId()
  const index = items.findIndex(item => item.id === activeId)
  const transition = useRef<{ next: Id; direction: number; height: number; snapshot: HTMLElement } | null>(null)
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const [reduced, setReduced] = useState(() => window.matchMedia(reducedMotion).matches)
  const [playback, setPlayback] = useState(() => !window.matchMedia(reducedMotion).matches)
  const [playedLinkVersion, setPlayedLinkVersion] = useState(0)
  const [visible, setVisible] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [touching, setTouching] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const selectableCount = items.filter(item => item.autoplay !== false).length
  const manualOnly = items[index]?.autoplay === false
  const autoplay = playback && playedLinkVersion === deepLinkVersion
  const running = autoplay && !manualOnly && visible && !hovered && !focused && !touching && selectableCount > 1

  // Scroll only the directory. A deep link or an automatic change must never
  // move the page, even when the carousel is below the current viewport.
  useLayoutEffect(() => {
    const row = directory.current
    const button = row?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
    if (!row || !button) return
    const revealSelection = () => {
      if (row.scrollWidth <= row.clientWidth) return
      const track = row.getBoundingClientRect()
      const selection = button.getBoundingClientRect()
      const peek = Math.max(0, Math.min(20, (track.width - selection.width) / 2))
      if (selection.left < track.left + peek) row.scrollLeft += selection.left - track.left - peek
      else if (selection.right > track.right - peek) row.scrollLeft += selection.right - track.right + peek
    }
    revealSelection()
    const resize = new ResizeObserver(revealSelection)
    resize.observe(row)
    resize.observe(button)
    return () => resize.disconnect()
  }, [activeId, items])

  useEffect(() => {
    const media = window.matchMedia(reducedMotion)
    const onMotion = () => {
      setReduced(media.matches)
      if (media.matches) setPlayback(false)
    }
    media.addEventListener('change', onMotion)
    let available = false
    let frame = 0
    const header = document.querySelector('.site-header')
    const updateStage = () => {
      frame = 0
      if (!available) return
      const rect = stage.current?.getBoundingClientRect()
      if (!rect) return
      const viewport = window.innerHeight
      const headerBottom = header?.getBoundingClientRect().bottom ?? 0
      const readableHeight = Math.min(rect.height, viewport - headerBottom)
      const onscreen = Math.min(rect.bottom, viewport) - Math.max(rect.top, headerBottom)
      setVisible(readableHeight > 0 && rect.top < viewport * .5 && onscreen >= readableHeight * .55)
    }
    const scheduleStage = () => {
      if (!frame) frame = window.requestAnimationFrame(updateStage)
    }
    // Wait for the reader to settle before measuring or starting the timer.
    // Both carousels used to read layout on every single scroll frame.
    const stopExposure = stage.current && observeArtworkExposure(stage.current, (exposed, scrolling) => {
      available = exposed && !scrolling
      if (available) scheduleStage()
      else setVisible(false)
    })
    const observer = new ResizeObserver(scheduleStage)
    if (stage.current) observer.observe(stage.current)
    window.addEventListener('resize', scheduleStage)
    return () => {
      observer.disconnect()
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', scheduleStage)
      stopExposure?.()
      media.removeEventListener('change', onMotion)
    }
  }, [])

  const select = useCallback((next: number, direction: number, reason: ChangeReason) => {
    const item = items[next]
    if (!item || document.querySelector('dialog[open]')) return
    if (reason === 'manual') {
      setPlayback(false)
      const section = stage.current?.closest('section')
      const heading = section?.querySelector('.showcase-heading-line')
      const header = document.querySelector('.site-header')
      if (section && heading && header && heading.getBoundingClientRect().top < header.getBoundingClientRect().bottom - 1) {
        section.scrollIntoView({ block:'start', behavior:'instant' })
      }
    }
    if (item.id === activeId) {
      if (reason === 'manual') onChange(item.id, reason)
      return
    }
    if (!reduced && slide.current && stage.current && typeof slide.current.animate === 'function') {
      transition.current = { next: item.id, direction, height: stage.current.clientHeight, snapshot: lastFrame(slide.current) }
    }
    if (reason === 'manual') setAnnouncement(`${item.label}，第 ${next + 1} 项，共 ${items.length} 项`)
    onChange(item.id, reason)
  }, [items, activeId, reduced, onChange])

  const advance = useCallback((step: number, reason: ChangeReason) => {
    let next = (index + step + items.length) % items.length
    if (reason === 'auto') {
      while (next !== index && items[next].autoplay === false) next = (next + 1) % items.length
    }
    select(next, step, reason)
  }, [index, items, select])

  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => {
      if (!document.hidden) advance(1, 'auto')
    }, dwell)
    return () => window.clearTimeout(timer)
  }, [running, advance])

  // Give the current image and any foreground navigation priority. Only
  // decode the next pair once the visitor has actually stopped here.
  useEffect(() => {
    if (!visible || !nextImages || prepared.current === nextImages) return
    const timer = window.setTimeout(() => {
      if (document.hidden || previewBudget() !== 'full') return
      prepared.current = nextImages
      for (const src of nextImages) {
        const image = new Image()
        image.fetchPriority = 'low'
        image.src = src
        void image.decode().catch(() => {}) // The visible exhibit owns retries.
      }
    }, 800)
    return () => window.clearTimeout(timer)
  }, [visible, nextImages])

  useLayoutEffect(() => {
    const change = transition.current
    transition.current = null
    const old = ghost.current
    const live = slide.current
    const frame = stage.current
    if (!change || change.next !== activeId || !old || !live || !frame) return
    old.replaceChildren(change.snapshot)
    const timing = { duration: 460, easing: 'cubic-bezier(.32,.05,.19,1)' }
    const distance = change.direction * 100
    const animations: Animation[] = []
    if (seam.current && window.matchMedia('(max-width:930px)').matches && CSS.supports('clip-path', 'inset(0)')) {
      // Translating two full panels (including a copied canvas) stalls the
      // first switch on high-DPI phones. Move a shared cut across them.
      const forward = distance > 0
      const left = 'inset(0 100% 0 0)'
      const right = 'inset(0 0 0 100%)'
      const start = 'inset(0 calc(100% - 1px) 0 0)'
      const end = 'inset(0 0 0 calc(100% - 1px))'
      animations.push(
        live.animate({ clipPath:[forward ? right : left, 'inset(0)'] }, timing),
        old.animate({ clipPath:['inset(0)', forward ? left : right] }, timing),
        seam.current.animate({ clipPath:forward ? [end, start] : [start, end] }, timing),
      )
    } else {
      animations.push(
        live.animate([{ transform: `translateX(${distance}%)` }, { transform: 'translateX(0)' }], timing),
        old.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-distance}%)` }], timing),
      )
    }
    const newHeight = live.getBoundingClientRect().height
    if (Math.abs(newHeight - change.height) > 1) {
      animations.push(frame.animate([{ height: `${change.height}px` }, { height: `${newHeight}px` }], timing))
    }
    const clear = () => { if (old.firstChild === change.snapshot) old.replaceChildren() }
    void Promise.all(animations.map(animation => animation.finished)).then(clear, clear)
    return () => {
      animations.forEach(animation => animation.cancel())
      clear()
    }
  }, [activeId])

  function keys(event: KeyboardEvent<HTMLElement>) {
    const target = event.target as HTMLElement
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    if (picker.current?.contains(target)) {
      const buttons = Array.from(picker.current.querySelectorAll<HTMLButtonElement>('li button'))
      const current = buttons.indexOf(target as HTMLButtonElement)
      if (current < 0) return
      const positions: Record<string, number> = {
        ArrowUp: (current + buttons.length - 1) % buttons.length, ArrowDown: (current + 1) % buttons.length,
        Home: 0, End: buttons.length - 1,
      }
      if (Object.hasOwn(positions, event.key)) {
        event.preventDefault()
        buttons[positions[event.key]].focus()
      }
      return
    }
    if (target !== stage.current && !target.closest('.showcase-index, .showcase-controls')) return
    const count = items.length
    let next: number, direction: number
    switch (event.key) {
      case 'ArrowRight': direction = 1; next = (index + 1) % count; break
      case 'ArrowLeft': direction = -1; next = (index - 1 + count) % count; break
      case 'Home': direction = -1; next = 0; break
      case 'End': direction = 1; next = count - 1; break
      default: return
    }
    event.preventDefault()
    select(next, direction, 'manual')
    if (target.closest('.showcase-index')) directory.current?.querySelectorAll('button')[next]?.focus({ preventScroll: true })
  }

  function hold() {
    // Keep the chosen item in place once someone starts working with it.
    setPlayback(false)
    onChange(activeId, 'manual')
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    swiped.current = false
    const target = event.target as Element
    if (target.closest('canvas,input[type="range"]') && event.isPrimary && event.pointerType !== 'touch') hold()
    if (event.pointerType !== 'touch') return
    setTouching(true)
    swipe.current = event.isPrimary && (target.closest('.project-visual') || !target.closest(ownsGesture))
      ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null
  }
  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = swipe.current
    swipe.current = null
    setTouching(false)
    if (event.pointerType === 'touch' && (event.target as Element).closest('canvas,input[type="range"]')) hold()
    if (!start || start.id !== event.pointerId) return
    const dx = event.clientX - start.x, dy = event.clientY - start.y
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swiped.current = true
      advance(dx < 0 ? 1 : -1, 'manual')
    }
  }

  if (index < 0) return null
  const status = touching || focused ? '操作中暂停' : hovered ? '悬停暂停' : '每 8 秒'
  const playLabel = autoplay ? '暂停轮播' : '开始轮播'
  const directoryName = ariaLabel.replace(/轮播$/, '') + '目录'
  return (
    <div className={`showcase-carousel ${className}`.trim()} role="region" aria-roledescription="轮播" aria-label={ariaLabel}
      data-active={activeId} data-autoplay={autoplay} data-running={running} onKeyDown={keys}
      onFocusCapture={event => setFocused(Boolean(stage.current?.contains(event.target)) || event.target.matches(':focus-visible'))}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
      <div className="showcase-heading-line">
        {heading}
      </div>
      <div className="showcase-index" role="group" aria-label="选择展示项" ref={directory}
        onPointerMove={event => { if (event.pointerType === 'mouse' || event.pointerType === 'pen') setHovered(true) }}
        onPointerLeave={() => setHovered(false)} onTouchStart={() => setTouching(true)}
        onTouchEnd={() => setTouching(false)} onTouchCancel={() => setTouching(false)}>
        {items.map((item, i) => (
          <button key={item.id} type="button" aria-pressed={item.id === activeId} aria-controls={stageId}
            title={item.label} tabIndex={item.id === activeId ? 0 : -1}
            onClick={() => select(i, i > index ? 1 : -1, 'manual')}>
            {item.thumbnail && <img src={item.thumbnail} alt="" loading="lazy" />}
            <span>{item.label}</span>
          </button>
        ))}
      </div>
      <div className="showcase-transport">
        <button type="button" className="showcase-directory-toggle" aria-haspopup="dialog" aria-controls={pickerId}
          title="打开目录" ref={pickerButton}
          onClick={() => {
            picker.current?.showModal()
            const current = picker.current?.querySelector<HTMLButtonElement>('[aria-current="true"]')
            current?.focus({ preventScroll:true })
            current?.scrollIntoView({ block:'nearest', behavior:'instant' })
          }}>
          <span className="showcase-position">{index + 1} / {items.length}</span>
          <span className="directory-label">目录</span><ChevronDown size={14} />
        </button>
        {getShareHash && <ShareLink key={activeId} onShare={hold} label={shareLabel} fragment={() => getShareHash(activeId)} />}
        <div className="showcase-controls" role="group" aria-label="轮播控制">
          <button type="button" className="showcase-play" aria-label={manualOnly ? '手动浏览' : autoplay ? '自动切换，暂停轮播' : playLabel} aria-controls={stageId}
            title={manualOnly ? '此项目可手动浏览' : `${playLabel} · ${autoplay ? status : '每 8 秒'}`}
            disabled={manualOnly || selectableCount < 2}
            onClick={() => {
              if (autoplay) { hold(); return }
              setPlayback(true)
              setPlayedLinkVersion(deepLinkVersion)
              setFocused(false)
              onChange(activeId, 'resume')
            }}>
            {autoplay && !manualOnly ? <Repeat2 size={16} /> : <Play size={14} />}
            {manualOnly ? '手动浏览' : autoplay ? '自动切换' : playLabel}
            <span className="showcase-progress" key={activeId} aria-hidden="true" />
          </button>
          <button type="button" className="showcase-prev" aria-label="上一项" aria-controls={stageId} title="上一项" onClick={() => advance(-1, 'manual')}><ArrowLeft size={18} /></button>
          <button type="button" className="showcase-next" aria-label="下一项" aria-controls={stageId} title="下一项" onClick={() => advance(1, 'manual')}><ArrowRight size={18} /></button>
        </div>
      </div>
      <dialog id={pickerId} ref={picker} className="showcase-directory" aria-labelledby={pickerId + '-heading'}
        onClose={() => pickerButton.current?.focus({ preventScroll:true })}
        onClick={event => { if (event.target === event.currentTarget) picker.current?.close() }}>
        <header>
          <h3 id={pickerId + '-heading'}>{directoryName} <span>{items.length} 项</span></h3>
          <button type="button" aria-label="关闭目录" onClick={() => picker.current?.close()}><X size={19} /></button>
        </header>
        <ol>
          {items.map((item, i) => <li key={item.id}>
            <button type="button" aria-current={item.id === activeId ? 'true' : undefined}
              onClick={() => {
                picker.current?.close()
                select(i, i > index ? 1 : -1, 'manual')
              }}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              {item.thumbnail && <img src={item.thumbnail} alt="" loading="lazy" />}
              <strong>{item.label}{item.autoplay === false && <small>筹备中</small>}</strong>
              {item.id === activeId && <Check size={17} />}
            </button>
          </li>)}
        </ol>
      </dialog>
      <div className="showcase-stage" id={stageId} ref={stage} tabIndex={0} role="group"
        aria-roledescription="展示页" aria-label={`${items[index].label}，${index + 1} / ${items.length}`}
        onPointerMove={event => { if (event.pointerType === 'mouse' || event.pointerType === 'pen') setHovered(true) }}
        onPointerLeave={() => setHovered(false)}
        onClickCapture={event => {
          if (swiped.current && event.detail) { event.preventDefault(); event.stopPropagation(); return }
          if ((event.target as Element).closest(ownsGesture)) hold()
        }}
        onKeyDownCapture={event => {
          if ((event.target as Element).matches('canvas,input') && event.key !== 'Tab') hold()
        }}
        onPointerDownCapture={pointerDown} onPointerUpCapture={pointerUp}
        onPointerCancelCapture={() => { swipe.current = null; setTouching(false) }}>
        <div ref={slide} className="showcase-slide" key={activeId}>{children}</div>
        <div ref={ghost} className="showcase-ghost" aria-hidden="true" inert />
        {mobileReveal && <span ref={seam} className="showcase-seam" aria-hidden="true" />}
      </div>
      <span className="sr-only" role="status">{announcement}</span>
    </div>
  )
}
