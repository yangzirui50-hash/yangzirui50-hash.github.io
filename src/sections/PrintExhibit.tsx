import { useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Expand, Play, RefreshCw } from 'lucide-react'
import VaultCaseLink from '../components/VaultCaseLink'
import { vaultViews } from '../data/exhibits'
import { galleryChapters, mtg, vaultFilms } from '../data/mtg'
import { profile } from '../data/portfolio'
import { replaceAnchor } from '../lib/anchor'
import { printLink } from '../lib/galleryLinks'
import VaultPrints from './VaultPrints'
import VaultViewer from './VaultViewer'
import './PrintExhibit.css'

type Props = { selected: number; select: (index: number) => void; split: number; setSplit: (value: number) => void }

export default function PrintExhibit({ selected, select, split, setSplit }: Props) {
  const uid = useId()
  const view = vaultViews[selected]
  const film = view.id === 'film'
  const trigger = useRef<HTMLButtonElement>(null)
  const [enlarged, setEnlarged] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState(false)
  const [chapter, setChapter] = useState(0)
  const [failed, setFailed] = useState(false)
  const surface = useRef<HTMLDivElement>(null)
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null)
  const dragged = useRef(false)

  useEffect(() => {
    const zone = surface.current
    if (!zone) return
    // A fast horizontal flick can start browser inertia and swallow the next tap.
    // Never intercept vertical page scroll, pinch zoom, card drags or native video.
    function horizontalMove(event: TouchEvent) {
      const start = swipe.current
      if (!start || !event.cancelable || event.touches.length !== 1) return
      const touch = event.touches[0]
      if (Math.abs(touch.clientX - start.x) > Math.abs(touch.clientY - start.y) * 1.5) event.preventDefault()
    }
    zone.addEventListener('touchmove', horizontalMove, { passive:false })
    return () => zone.removeEventListener('touchmove', horizontalMove)
  }, [])

  useEffect(() => {
    const player = video.current
    if (!film || !player) return
    const pause = () => player.pause()
    const visibility = () => { if (document.hidden) pause() }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !document.fullscreenElement && !document.pictureInPictureElement) pause()
    })
    observer.observe(player)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', pause)
    return () => {
      pause()
      observer.disconnect()
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', pause)
    }
  }, [film])

  function play(time?: number) {
    const player = video.current
    if (!player) return
    if (player.error) {
      setFailed(false)
      player.load()
    }
    if (time !== undefined) player.currentTime = time
    void player.play().catch(() => { /* Native controls remain available if playback needs another tap. */ })
  }

  function switchTo(index: number) {
    if (vaultViews[index].id === 'film') {
      // The same button also starts playback from a shared poster.
      if (!film) flushSync(() => select(index))
      if (video.current?.paused) play()
      const frame = surface.current
      if (frame && frame.getBoundingClientRect().bottom > window.innerHeight) {
        frame.scrollIntoView({ block:'start', behavior:'instant' })
      }
    } else if (selected !== index) {
      video.current?.pause()
      select(index)
    }
  }

  return <article className="exhibition-work print-exhibit" aria-labelledby={uid}>
    <div ref={surface} className="exhibition-surface print-surface" data-view={view.id} data-swipe-zone=""
      onPointerDown={event => {
        dragged.current = false
        swipe.current = null
        const target = event.target as Element
        if (!event.isPrimary || event.button !== 0 || target.closest('video,input,a,.print-preview,.film-retry')) return
        swipe.current = { id:event.pointerId, x:event.clientX, y:event.clientY }
        const owner = target.closest('button') ?? event.currentTarget
        owner.setPointerCapture(event.pointerId)
      }}
      onPointerCancel={() => { swipe.current = null }}
      onPointerUp={event => {
        const start = swipe.current
        swipe.current = null
        if (!start || start.id !== event.pointerId) return
        const dx = event.clientX - start.x
        if (Math.abs(dx) < 32 || Math.abs(dx) < Math.abs(event.clientY - start.y) * 1.5) return
        dragged.current = true
        // Use the same activation path as a tap so the surrounding carousel also pauses.
        event.currentTarget.querySelectorAll<HTMLButtonElement>('.exhibition-switch button')[dx > 0 ? 1 : 0].click()
      }}
      onClickCapture={event => {
        if (dragged.current && event.detail) { event.preventDefault(); event.stopPropagation() }
      }}>
      <header className="print-toolbar">
        <div className="exhibition-title">
          <span>{film ? vaultFilms.gallery.subtitle : 'MTG Vault'}</span>
          <h3 id={uid}>{film ? vaultFilms.gallery.title : 'src' in view ? view.title : '印次之间'}</h3>
        </div>
        <div className="exhibition-switch" role="group" aria-label="卡面与短片"
          onKeyDown={event => {
            if (event.altKey || event.metaKey || event.ctrlKey) return
            if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return
            event.preventDefault()
            const index = event.key === 'ArrowRight' || event.key === 'End' ? 1 : 0
            const button = event.currentTarget.querySelectorAll('button')[index]
            button.focus({ preventScroll:true })
            button.click()
          }}>
          {vaultViews.slice(0, 2).map((item, index) => <button key={item.id} type="button"
            aria-pressed={index === selected} aria-controls={uid + '-stage'} onClick={() => switchTo(index)}>
            {item.id === 'film' && <Play size={13} fill="currentColor" aria-hidden="true"/>}
            {item.title}{item.id === 'film' && <small>{vaultFilms.gallery.duration}</small>}
          </button>)}
        </div>
      </header>
      <div className="print-panel" id={uid + '-stage'}>
        {!film && ('src' in view ? <button ref={trigger} type="button" className="print-preview" aria-haspopup="dialog"
          aria-label={'放大查看' + view.title} onClick={() => setEnlarged(true)}>
          <picture>
            <source media="(max-width: 640px)" srcSet={view.mobile} />
            <img src={view.src} alt={view.alt} width={view.width} height={view.height} decoding="async" />
          </picture>
          <span><Expand size={14} aria-hidden="true" />放大查看</span>
        </button> : <VaultPrints split={split} onChange={setSplit}
          onCommit={value => replaceAnchor(printLink({ selected, split:value }))} />)}
        {(film || started) && <div className="print-cinema" hidden={!film}>
          <video ref={video} src={mtg.galleryFilm} poster={mtg.galleryPoster} controls playsInline preload="none"
            aria-label={`${vaultFilms.gallery.title}，${vaultFilms.gallery.subtitle}，${vaultFilms.gallery.duration}`} onPlay={() => setStarted(true)}
            onError={() => setFailed(true)}
            onTimeUpdate={event => {
              const time = event.currentTarget.currentTime
              const next = galleryChapters.findIndex(mark => mark.time > time)
              setChapter((next < 0 ? galleryChapters.length : next) - 1)
            }}>
            <track kind="subtitles" src={mtg.galleryTracks.en} srcLang="en" label="English" />
            <track kind="subtitles" src={mtg.galleryTracks.zh} srcLang="zh" label="简体中文" />
          </video>
          {failed && <div className="film-retry" role="status">
            <p>短片暂时无法播放</p>
            <button type="button" onClick={() => play()}><RefreshCw size={15}/>重新加载</button>
            <a href={mtg.galleryFilm} target="_blank" rel="noreferrer">单独打开短片</a>
          </div>}
        </div>}
      </div>
    </div>
    <div className="exhibition-caption">
      {film ? <div className="print-chapters" role="group" aria-label="跳转至短片章节">
        {galleryChapters.map((item,index) => <button type="button" key={item.time} aria-current={index === chapter ? 'true' : undefined}
          onClick={() => play(item.time)}><span>00:{String(item.time).padStart(2,'0')}</span>{item.title}</button>)}
      </div> : <p aria-live="polite">{view.detail}</p>}
      {(film || view.id === 'printings') && <small className="print-credit">
        <span>{film ? '短片编排' : '交互对照'} · {profile.chineseName}</span>
        <span>卡图 © Wizards of the Coast</span>
      </small>}
      <VaultCaseLink from={printLink({ selected, split })} />
    </div>
    {enlarged && <VaultViewer initial="guide" initialStep={view.id === 'pnl' ? 3 : 0} onClose={() => {
      setEnlarged(false)
      trigger.current?.focus({ preventScroll:true })
    }} />}
  </article>
}
