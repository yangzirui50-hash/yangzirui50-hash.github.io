import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { ArrowUpRight, BookOpen, CirclePlay, RefreshCw, X, ZoomIn, ZoomOut } from 'lucide-react'
import { mtg, vaultSteps, filmChapters, galleryChapters } from '../data/mtg'
import VaultPrints from './VaultPrints'
import './VaultViewer.css'

export type VaultMode = 'film' | 'guide'
type Props = { initial: VaultMode | 'gallery'; initialStep?: number; onClose: () => void }

function timestamp(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
}

function GuideImage({ index }: { index: number }) {
  const frame = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(false)
  const [failed, setFailed] = useState(false)
  const drag = useRef<{ x:number; y:number; left:number; top:number; moved:boolean } | null>(null)
  const shot = vaultSteps[index]

  function enlarge(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail && drag.current?.moved) return
    const rect = event.currentTarget.getBoundingClientRect()
    // Use the visible image, excluding any letterbox around the screenshot.
    const scale = Math.min(rect.width / shot.width, rect.height / shot.height)
    const x = .5 + (event.detail ? (event.clientX - rect.left - rect.width / 2) / (shot.width * scale) : 0)
    const y = .5 + (event.detail ? (event.clientY - rect.top - rect.height / 2) / (shot.height * scale) : 0)
    setZoom(!zoom)
    requestAnimationFrame(() => {
      const pane = frame.current
      if (pane) pane.scrollTo(zoom ? 0 : pane.scrollWidth * x - pane.clientWidth / 2,
        zoom ? 0 : pane.scrollHeight * y - pane.clientHeight / 2)
    })
  }

  return <><div className="vault-image" ref={frame} data-zoom={zoom}>
    {failed ? <div className="vault-error" role="status"><p>图像未能载入。</p>
      <button type="button" onClick={() => setFailed(false)}><RefreshCw size={16} />重新加载</button></div> :
    <button type="button" className="vault-enlarge" aria-label={(zoom ? '缩小' : '放大') + shot.title} aria-pressed={zoom} onClick={enlarge}
      onPointerDown={event => {
        drag.current = null
        if (!zoom || event.pointerType !== 'mouse' || event.button !== 0 || !frame.current) return
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = { x:event.clientX, y:event.clientY, left:frame.current.scrollLeft, top:frame.current.scrollTop, moved:false }
      }}
      onPointerMove={event => {
        const start = drag.current
        if (!start || !event.currentTarget.hasPointerCapture(event.pointerId) || !frame.current) return
        const dx = start.x - event.clientX, dy = start.y - event.clientY
        if (!start.moved && Math.hypot(dx, dy) < 4) return
        start.moved = true
        frame.current.scrollTo(start.left + dx, start.top + dy)
      }}>
      <img src={shot.src} width={shot.width} height={shot.height} alt={shot.alt} draggable={false} onError={() => setFailed(true)} />
      <span>{zoom ? <ZoomOut size={16} /> : <ZoomIn size={16} />}{zoom ? '缩小' : '放大'}</span>
    </button>}
  </div>
    {zoom && <button type="button" className="vault-restore" onClick={() => {
      setZoom(false)
      frame.current?.querySelector('button')?.focus({preventScroll:true})
    }}><ZoomOut size={16}/>还原</button>}
  </>
}

export default function VaultViewer({ initial, initialStep = 0, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const position = useRef(0)
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState(initial)
  const [failed, setFailed] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [slow, setSlow] = useState(false)
  const gallery = mode === 'gallery'
  const film = mode !== 'guide'
  const [split, setSplit] = useState(50)
  const [portrait] = useState(() => window.matchMedia('(max-width: 680px) and (orientation: portrait)').matches)
  const [guideIndex, setGuideIndex] = useState(initialStep)
  const vertical = mode === 'film' && portrait
  const movie = gallery ? mtg.galleryFilm : vertical ? mtg.portrait : mtg.demo
  const poster = gallery ? mtg.galleryPoster : vertical ? mtg.verticalPoster : mtg.poster
  const subtitles = gallery ? 'gallery' : 'brief'
  const shot = vaultSteps[guideIndex]
  const chapters = gallery ? galleryChapters : film ? filmChapters : vaultSteps
  const active = film ? step : guideIndex

  useEffect(() => { dialog.current?.showModal() }, [])
  useEffect(() => {
    if (!waiting || failed || !film) return
    const timer = window.setTimeout(() => setSlow(true), 5500)
    return () => window.clearTimeout(timer)
  }, [waiting, failed, film])

  function buffer(active: boolean) {
    setWaiting(active)
    if (!active) setSlow(false)
  }
  function switchTo(next: VaultMode) {
    if (mode === next) return
    buffer(false)
    setFailed(false)
    setMode(next)
  }
  function choose(index: number) {
    if (!film) {
      setGuideIndex(index)
      return
    }
    setStep(index)
    position.current = chapters[index].time
    if (video.current && !failed) {
      video.current.currentTime = position.current
      void video.current.play().catch(() => { /* Playback controls stay available. */ })
    }
  }

  return <dialog ref={dialog} className={'case-film' + (film ? '' : ' case-guide')}
    aria-labelledby="case-film-title" onClose={onClose}
    onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}
    onKeyDown={event => {
      if (event.altKey || event.metaKey || event.ctrlKey || event.target instanceof HTMLVideoElement || event.target instanceof HTMLInputElement ||
        (event.target as Element).closest('[data-zoom=true]')) return
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
      event.preventDefault()
      const next = (active + (event.key === 'ArrowRight' ? 1 : -1) + chapters.length) % chapters.length
      choose(next)
      if ((event.target as Element).closest('.vault-chapters')) {
        dialog.current?.querySelectorAll<HTMLButtonElement>('.vault-chapters button')[next].focus()
      }
    }}>
    <div className="vault-inner">
      <header>
        <h3 id="case-film-title">{gallery ? '藏于光中' : 'MTG Vault'}</h3>
        {gallery ? <span className="vault-genre">卡册短片 · 00:48</span> : <div className="vault-mode" role="group" aria-label="查看方式">
          <button type="button" aria-pressed={film} onClick={() => switchTo('film')}><CirclePlay size={16}/>项目速览</button>
          <button type="button" aria-pressed={!film} onClick={() => switchTo('guide')}><BookOpen size={16}/>示例账本</button>
        </div>}
        <button type="button" className="vault-close" aria-label={gallery ? '关闭卡册短片' : '关闭 MTG Vault'} onClick={() => dialog.current?.close()}><X size={19}/></button>
      </header>

      <div className="vault-surface" data-portrait={vertical || undefined}>
        {film ? <>
          {!failed && <video ref={video} src={movie} controls playsInline autoPlay
            poster={poster} aria-label={gallery ? '藏于光中，48 秒，配乐及中文字幕' : 'MTG Vault 项目速览，45 秒，配乐及中文字幕'}
            onLoadStart={() => buffer(true)} onWaiting={() => buffer(true)}
            onCanPlay={() => buffer(false)} onPlaying={() => buffer(false)}
            onLoadedMetadata={event => { if (position.current > 0) event.currentTarget.currentTime = position.current }}
            onTimeUpdate={event => {
              const time = event.currentTarget.currentTime
              if (event.currentTarget.readyState < 1) return
              position.current = time
              const next = chapters.findIndex(item => item.time > time)
              setStep((next === -1 ? chapters.length : next) - 1)
            }}
            onError={() => { setFailed(true); buffer(false) }}>
            <track kind="subtitles" src={'/projects/mtg-vault/media/' + subtitles + '.en.vtt'} srcLang="en" label="English" />
            <track kind="subtitles" src={'/projects/mtg-vault/media/' + subtitles + '.zh.vtt'} srcLang="zh" label="简体中文" />
          </video>}
          {(failed || slow) && <div className="vault-error" role="status">
            <p>{failed ? '视频暂时无法播放。' : '视频还在加载。'}</p>
            {failed && <button type="button" onClick={() => setFailed(false)}><RefreshCw size={16}/>重试</button>}
            {gallery ? <a href={movie} target="_blank" rel="noreferrer">单独打开短片</a> :
              <button type="button" onClick={() => switchTo('guide')}><BookOpen size={16}/>查看示例账本</button>}
          </div>}
        </> : shot.interactive ? <VaultPrints split={split} onChange={setSplit} /> :
          <GuideImage key={guideIndex} index={guideIndex} />}
      </div>

      <div className="vault-panel">
        <div className="vault-chapters" role="group" aria-label={film ? '跳转至视频章节' : '选择界面'}>
          {chapters.map((item, index) => <button type="button" key={item.time} onClick={() => choose(index)}
            aria-pressed={active === index}>
            <span>{film ? timestamp(item.time) : String(index + 1).padStart(2, '0')}</span>{item.title}
          </button>)}
        </div>
        {!film && <div className="vault-caption">
          <p aria-live="polite">{shot.note}</p>
          {!shot.interactive && <a href={shot.src} target="_blank" rel="noreferrer">打开原图<ArrowUpRight size={15}/></a>}
        </div>}
      </div>
      <footer>
        <span>{gallery ? 'MTG Vault · 从三张地牌的光影，到按系列排列的数字卡册。' :
            film ? '应用 v35 · 配乐与中文字幕' : '演示版 v1.2 · 合成账本'}</span>
        <span>卡图 © Wizards of the Coast</span>
      </footer>
    </div>
  </dialog>
}
