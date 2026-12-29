import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, MoveHorizontal, Pause, Play } from 'lucide-react'
import type { Project, ProjectLink } from '../data/portfolio'
import { observeArtworkExposure } from '../lib/artworkExposure'
import { observeDataPreference, previewBudget } from '../lib/previewBudget'

type Props = {
  project: Project
  titleId: string
  poster: string
  movie: string
  alt: string
  link: ProjectLink
}

// The turntable follows yaw = 70 sin(2πt). Use its continuous return sweep
// for manual posing, so moving right always increases the viewing angle.
const arc = 70
const cycle = 2 * Math.PI
const angleAt = (phase: number) => arc * Math.sin(cycle * phase)
const phaseAt = (angle: number) => .5 - Math.asin(angle / arc) / cycle

export default function CharacterPreview({ project, titleId, poster, movie, alt, link }: Props) {
  const screen = useRef<HTMLDivElement>(null)
  const reel = useRef<HTMLVideoElement>(null)
  const slider = useRef<HTMLInputElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const frame = screen.current!, video = reel.current!, range = slider.current!, button = toggle.current!
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const allowMotion = () => !reduce.matches && previewBudget() === 'full'
    let available = false, visible = false, automatic = allowMotion(), hovering = false
    let motionAllowed = automatic
    let pending: number | undefined, animation = 0
    let drag: { id: number; x: number; y: number; active: boolean } | undefined

    function show(angle: number) {
      const value = String(Math.round(angle))
      if (range.value !== value) range.value = value
      const label = value + ' 度'
      if (range.getAttribute('aria-valuetext') !== label) range.setAttribute('aria-valuetext', label)
    }
    function tick() {
      if (video.paused || !video.duration) return
      show(angleAt(video.currentTime / video.duration))
      animation = requestAnimationFrame(tick)
    }
    function load() {
      if (!video.hasAttribute('src')) {
        video.preload = 'auto'
        video.src = movie
      }
    }
    function update() {
      setPlaying(automatic)
      if (!automatic || hovering || !visible || !available) {
        video.pause()
        return
      }
      load()
      void video.play().catch(error => {
        if (error.name !== 'AbortError') {
          automatic = false
          setPlaying(false)
        }
      })
    }
    // Keep at most one seek in the decoder, even on fast pointer moves.
    function flush() {
      if (pending === undefined || video.seeking || !video.duration) return
      video.currentTime = phaseAt(pending) * video.duration
      pending = undefined
    }
    function pose(angle: number) {
      video.pause()
      load()
      show(angle)
      pending = angle
      flush()
    }
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0) return
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, active: false }
      frame.setPointerCapture(e.pointerId)
    }
    function move(e: PointerEvent) {
      if (!e.isPrimary) return
      if (drag?.id === e.pointerId) {
        if (!drag.active) {
          const dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y)
          if (dx < 5 || dx < dy) return
          drag.active = true
          automatic = hovering = false
          setPlaying(false)
        }
      } else {
        if (e.pointerType !== 'mouse' || !automatic || !motionAllowed || !visible || !available) return
        hovering = true
      }
      const rect = frame.getBoundingClientRect()
      pose(arc * Math.max(-1, Math.min(1, 2 * (e.clientX - rect.left) / rect.width - 1)))
    }
    function leave() {
      if (!hovering) return
      hovering = false
      update()
    }
    function preferences() {
      // Network quality can change while someone studies a pose. Never
      // restart a deliberately paused reel in response to those events.
      const previous = motionAllowed
      motionAllowed = allowMotion()
      if (previous && !motionAllowed) {
        automatic = hovering = false
        update()
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .2
      if (!visible) hovering = false
      update()
    }, { threshold: .2 })
    observer.observe(frame)
    const stopExposure = observeArtworkExposure(frame, (exposed, scrolling) => {
      available = exposed && !scrolling
      update()
    })
    const stopData = observeDataPreference(preferences)
    reduce.addEventListener('change', preferences)
    const events = new AbortController()
    const options = { signal: events.signal }
    frame.addEventListener('pointerdown', down, options)
    frame.addEventListener('pointermove', move, options)
    frame.addEventListener('pointerleave', leave, options)
    frame.addEventListener('lostpointercapture', () => { drag = undefined }, options)
    video.addEventListener('loadedmetadata', flush, options)
    video.addEventListener('seeked', flush, options)
    video.addEventListener('loadeddata', () => { video.dataset.ready = '' }, options)
    video.addEventListener('playing', () => { cancelAnimationFrame(animation); tick() }, options)
    video.addEventListener('error', () => { video.removeAttribute('data-ready'); setFailed(true) }, options)
    range.addEventListener('focus', () => {
      if (range.matches(':focus-visible')) {
        automatic = hovering = false
        update()
      }
    }, options)
    range.addEventListener('input', () => {
      automatic = hovering = false
      setPlaying(false)
      pose(range.valueAsNumber)
    }, options)
    button.addEventListener('click', () => {
      automatic = !automatic
      hovering = false
      update()
    }, options)
    return () => {
      events.abort()
      observer.disconnect()
      stopExposure()
      stopData()
      reduce.removeEventListener('change', preferences)
      cancelAnimationFrame(animation)
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [movie])

  return <>
    <figure className="character-reel" aria-label="乔澄的 Unity 实机转面" data-swipe-zone="">
      <div className="character-screen" ref={screen}>
        <img src={poster} alt={alt} width="1600" height="900" draggable="false" />
        <video ref={reel} muted playsInline loop preload="none" aria-hidden="true" />
      </div>
      <div className="character-transport" hidden={failed}>
        <button ref={toggle} type="button" aria-label={playing ? '暂停自动转面' : '播放自动转面'}>
          {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
        </button>
        <input ref={slider} type="range" min={-arc} max={arc} defaultValue="0" aria-label="调整乔澄转面角度" aria-valuetext="0 度" />
        <span aria-hidden="true"><MoveHorizontal size={16} />拖动转面</span>
      </div>
    </figure>
    <div className="character-intro">
      <p className="character-credit">Unity 6 <i aria-hidden="true" /> 游戏角色 · {project.status}</p>
      <h3 id={titleId}>乔澄 <span lang="en">{project.title}</span></h3>
      <p className="character-note">{project.description}</p>
      <a className="case-film-trigger character-enter" href={link.href}>
        {link.label} <ArrowUpRight size={19} aria-hidden="true" />
      </a>
      <p className="character-byline">角色设计与建模 · AI 辅助</p>
    </div>
  </>
}
