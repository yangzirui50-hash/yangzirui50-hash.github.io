import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { Check, ArrowLeft, ArrowRight, Link2, Pause, Play, X } from 'lucide-react'
import './ShowcaseCarousel.css'

const dwell = 8000
const reducedMotion = '(prefers-reduced-motion: reduce)'
const ownsGesture = 'button,a,input,select,textarea,label,summary,canvas,video,dialog,[role="tab"],[role="slider"],[contenteditable="true"]'

type ChangeReason = 'auto' | 'manual'
type Item<Id extends string> = { id: Id; label: string; thumbnail?: string; autoplay?: boolean }
type Props<Id extends string> = {
  items: readonly Item<Id>[]
  activeId: Id
  onChange: (id: Id, reason: ChangeReason) => void
  ariaLabel: string
  heading?: ReactNode
  deepLinkVersion?: number
  getShareHash?: (id: Id) => string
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
  items, activeId, onChange, ariaLabel, heading, deepLinkVersion = 0, getShareHash, children, className = '',
}: Props<Id>) {
  const stage = useRef<HTMLDivElement>(null)
  const slide = useRef<HTMLDivElement>(null)
  const ghost = useRef<HTMLDivElement>(null)
  const directory = useRef<HTMLDivElement>(null)
  const share = useRef<HTMLDialogElement>(null)
  const stageId = useId()
  const shareId = useId()
  const index = items.findIndex(item => item.id === activeId)
  const transition = useRef<{ next: Id; direction: number; height: number; snapshot: HTMLElement } | null>(null)
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null)
  const [reduced, setReduced] = useState(() => window.matchMedia(reducedMotion).matches)
  const [playback, setPlayback] = useState(() => !window.matchMedia(reducedMotion).matches)
  const [playedLinkVersion, setPlayedLinkVersion] = useState(0)
  const [visible, setVisible] = useState(false)
  const [available, setAvailable] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [touching, setTouching] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [copiedId, setCopiedId] = useState<Id | null>(null)
  const [shareURL, setShareURL] = useState('')
  const copyReset = useRef<number | undefined>(undefined)
  const selectableCount = items.filter(item => item.autoplay !== false).length
  const manualOnly = items[index]?.autoplay === false
  const autoplay = playback && playedLinkVersion === deepLinkVersion
  const running = autoplay && !manualOnly && visible && available && !hovered && !focused && !touching && selectableCount > 1

  useEffect(() => () => window.clearTimeout(copyReset.current), [])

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
    const updatePage = () => setAvailable(!document.hidden && !document.querySelector('dialog[open]'))
    const dialogs = new MutationObserver(updatePage)
    dialogs.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] })
    document.addEventListener('visibilitychange', updatePage)
    media.addEventListener('change', onMotion)
    updatePage()
    let frame = 0
    const header = document.querySelector('.site-header')
    const updateStage = () => {
      frame = 0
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
    const observer = new ResizeObserver(scheduleStage)
    if (stage.current) observer.observe(stage.current)
    window.addEventListener('scroll', scheduleStage, { passive: true })
    window.addEventListener('resize', scheduleStage)
    scheduleStage()
    return () => {
      observer.disconnect()
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', scheduleStage)
      window.removeEventListener('resize', scheduleStage)
      dialogs.disconnect()
      document.removeEventListener('visibilitychange', updatePage)
      media.removeEventListener('change', onMotion)
    }
  }, [])

  const select = useCallback((next: number, direction: number, reason: ChangeReason) => {
    const item = items[next]
    if (!item || document.querySelector('dialog[open]')) return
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
    const animations = [
      live.animate([{ transform: `translateX(${distance}%)` }, { transform: 'translateX(0)' }], timing),
      old.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-distance}%)` }], timing),
    ]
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

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'touch') return
    setTouching(true)
    swipe.current = event.isPrimary && !(event.target as Element).closest(ownsGesture)
      ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null
  }
  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = swipe.current
    swipe.current = null
    setTouching(false)
    if (!start || start.id !== event.pointerId) return
    const dx = event.clientX - start.x, dy = event.clientY - start.y
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5) advance(dx < 0 ? 1 : -1, 'manual')
  }

  async function copyLink() {
    if (!getShareHash) return
    const url = new URL(location.href)
    url.hash = encodeURIComponent(getShareHash(activeId))
    try {
      await navigator.clipboard.writeText(url.href)
      setCopiedId(activeId)
      setAnnouncement(`已复制 ${items[index].label} 的链接`)
      window.clearTimeout(copyReset.current)
      copyReset.current = window.setTimeout(() => setCopiedId(null), 2200)
    } catch {
      setShareURL(url.href)
      share.current?.showModal()
    }
  }

  if (index < 0) return null
  const status = touching || focused ? '操作中暂停' : hovered ? '悬停暂停' : '每 8 秒'
  const playLabel = autoplay ? '暂停轮播' : '播放轮播'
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
        {getShareHash && <button type="button" className="showcase-share" title="复制当前作品链接" aria-label="复制当前作品链接" onClick={() => void copyLink()}>
          {copiedId === activeId ? <Check size={17} aria-hidden="true" /> : <Link2 size={18} aria-hidden="true" />}
          {copiedId === activeId && <span className="share-feedback">已复制</span>}
        </button>}
        <span className="showcase-position" aria-label={`第 ${index + 1} 项，共 ${items.length} 项`}>{index + 1} / {items.length}</span>
        <div className="showcase-controls" role="group" aria-label="轮播控制">
          <button type="button" aria-label="上一项" aria-controls={stageId} title="上一项" onClick={() => advance(-1, 'manual')}><ArrowLeft size={18} /></button>
          <button type="button" className="showcase-play" aria-label={manualOnly ? '手动浏览' : playLabel} aria-controls={stageId}
            title={manualOnly ? '此项目可手动浏览' : `${playLabel} · ${autoplay ? status : '每 8 秒'}`}
            disabled={manualOnly || selectableCount < 2}
            onClick={() => { setPlayback(!autoplay); setPlayedLinkVersion(deepLinkVersion); setFocused(false) }}>
            {autoplay && !manualOnly ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            <svg className="showcase-progress" key={activeId} viewBox="0 0 40 40" aria-hidden="true">
              <circle cx="20" cy="20" r="18.5" fill="none" strokeWidth="1.5" pathLength="1" />
            </svg>
          </button>
          <button type="button" aria-label="下一项" aria-controls={stageId} title="下一项" onClick={() => advance(1, 'manual')}><ArrowRight size={18} /></button>
        </div>
      </div>
      <div className="showcase-stage" id={stageId} ref={stage} tabIndex={0} role="group"
        aria-roledescription="展示页" aria-label={`${items[index].label}，${index + 1} / ${items.length}`}
        onPointerMove={event => { if (event.pointerType === 'mouse' || event.pointerType === 'pen') setHovered(true) }}
        onPointerLeave={() => setHovered(false)}
        onPointerDownCapture={pointerDown} onPointerUpCapture={pointerUp}
        onPointerCancelCapture={() => { swipe.current = null; setTouching(false) }}>
        <div ref={slide} className="showcase-slide" key={activeId}>{children}</div>
        <div ref={ghost} className="showcase-ghost" aria-hidden="true" inert />
      </div>
      {getShareHash && <dialog className="showcase-share-dialog" ref={share} aria-labelledby={shareId}>
        <form method="dialog">
          <div>
            <h3 id={shareId}>当前作品链接</h3>
            <button type="submit" aria-label="关闭链接窗口"><X size={18} aria-hidden="true" /></button>
          </div>
          <input aria-label="作品链接，选择后可复制" value={shareURL} readOnly onFocus={event => event.target.select()} />
        </form>
      </dialog>}
      <span className="sr-only" role="status">{announcement}</span>
    </div>
  )
}
