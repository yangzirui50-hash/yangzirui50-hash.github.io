import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, Camera, Check, ChevronDown, Expand, Move, Pause, Play, RotateCcw, Settings2, X } from 'lucide-react'
import ShareLink from '../components/ShareLink'
import FluxField from '../components/FluxField'
import { palettes, usePalette } from '../hooks/usePalette'
import type { useFlowSettings } from '../hooks/useFlowSettings'
import { flowShapes } from '../lib/galleryLinks'

type Settings = ReturnType<typeof useFlowSettings>

const contours = {
  bloom: 'M2 13C2 3 25-1 25 10C25 21 7 20 8 12C9 6 20 6 19 11C18 14 14 14 14 12',
  halo: 'M2 14C-2 7 22 1 26 8C30 16 7 21 2 14ZM6 13C3 8 20 4 22 9C24 14 8 17 6 13Z',
  wings: 'M14 11C10 5 2 1 2 9C2 18 7 19 14 11C22 2 26 4 26 11C26 19 20 18 14 11Z',
}

function FlowControls({ settings, id }: { settings: Settings; id?: string }) {
  const { strength, shape, setShape, setStrength, reset } = settings
  const { palette, setPalette } = usePalette()
  const uid = useId()
  const percent = Math.round(strength * 100)
  return <div className="vg-live-controls" id={id}>
    <div className="flow-shapes" role="group" aria-label="流场形态">
      {flowShapes.map(({ id, label }) =>
        <button key={id} type="button" aria-pressed={shape === id} onClick={() => setShape(id)}>
          <svg viewBox="0 0 28 22" width="23" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <path d={contours[id]} />
          </svg>{label}</button>)}
    </div>
    <div className="vg-intensity" style={{ '--level':percent + '%' } as CSSProperties}>
      <label htmlFor={uid}>涡旋强度</label>
      <input id={uid} type="range" className="art-range" min="0" max="100" step="1" value={percent}
        aria-valuetext={percent + '%'} onChange={event => setStrength(Number(event.target.value) / 100)} />
      <output htmlFor={uid}>{percent}%</output>
    </div>
    <fieldset className="vg-palette"><legend className="sr-only">流场与全站色彩主题</legend>
      {palettes.map(item => <label key={item.id} className="vg-palette-option" data-tone={item.id} title={'全站切换为' + item.name}>
        <input type="radio" name={uid + '-palette'} value={item.id} checked={palette === item.id} onChange={() => setPalette(item.id)} />
        <span className="header-swatch" aria-hidden="true" />{item.name}
      </label>)}
    </fieldset>
    <button type="button" className="vg-live-reset" title="还原流场形态和强度" onClick={reset}><RotateCcw size={15} />还原</button>
  </div>
}

function FlowPlayback({ settings }: { settings: Settings }) {
  const label = settings.running ? '暂停流场' : '播放流场'
  return <button className="flow-play" type="button" title={label} aria-label={label} onClick={() => settings.setRunning(!settings.running)}>
    {settings.running ? <Pause size={16} /> : <Play size={16} />}
  </button>
}

export default function FlowExhibit({ settings }: { settings: Settings }) {
  const { running, strength, shape, resetKey } = settings
  const { palette } = usePalette()
  const inline = useRef<HTMLDivElement>(null)
  const full = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const [immersive, setImmersive] = useState(false)
  const [parametersOpen, setParametersOpen] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const controlsId = useId()
  const time = useRef<HTMLInputElement>(null)
  const readout = useRef<HTMLOutputElement>(null)
  const [saved, setSaved] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  function onTime(seconds: number) {
    const input = time.current
    if (!input || !readout.current) return
    const value = Math.floor(seconds * 10) / 10
    const text = value.toFixed(1) + ' s'
    if (input.valueAsNumber === value && readout.current.value === text) return
    if (value > Number(input.max)) input.max = String(Math.ceil(value / 60) * 60)
    input.value = String(value)
    input.style.setProperty('--level', 100 * value / Number(input.max) + '%')
    input.setAttribute('aria-valuetext', text)
    readout.current.value = text
  }
  const [mount] = useState(() => {
    const node = document.createElement('div')
    node.className = 'flow-canvas-mount'
    return node
  })
  // Keep the simulation, including its pointer field and clock, alive across views.
  useLayoutEffect(() => {
    inline.current?.append(mount)
    return () => mount.remove()
  }, [mount])

  function enter() {
    if (!full.current || !dialog.current) return
    full.current.append(mount)
    dialog.current.showModal()
    setImmersive(true)
  }
  function capture() {
    const canvas = mount.querySelector('canvas')
    if (!canvas || !canvas.dataset.painted) { setSaveError(true); return }
    setSaveError(false)
    const save = (blob: Blob | null) => {
      if (!blob) { setSaveError(true); return }
      const link = document.createElement('a')
      link.download = 'ZY-Vector-Bloom-' + shape + '-' + palette + '-' + Date.now() + '.png'
      link.href = URL.createObjectURL(blob)
      document.body.append(link)
      link.click()
      link.remove()
      setSaved(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setSaved(false), 2000)
      window.setTimeout(() => URL.revokeObjectURL(link.href), 15000)
    }
    try {
      const still = settings.renderStill.current?.() ?? canvas
      still.toBlob(blob => {
        if (blob || still === canvas) save(blob)
        else canvas.toBlob(save, 'image/png')
      }, 'image/png')
    } catch {
      canvas.toBlob(save, 'image/png')
    }
  }
  const snapshot = <button type="button" className="flow-save" onClick={capture} title="保存高清 PNG" aria-label="保存这一帧为高清 PNG">
    {saved ? <Check size={17} /> : <Camera size={17} aria-hidden="true" />}
  </button>
  const error = saveError && <span className="flow-error" role="alert">暂时无法保存画面，请稍后再试。</span>

  return <article className="vg-live" aria-labelledby="vg-live-name" data-palette={palette}
    data-running={running} data-parameters-open={parametersOpen}>
    <div className="vg-live-stage">
      <div className="vg-live-title"><span>实时生成艺术</span><h3 id="vg-live-name">Vector <em>Bloom</em></h3></div>
      <div className="vg-live-actions">
        <FlowPlayback settings={settings} />
        {snapshot}
        <button ref={opener} type="button" aria-haspopup="dialog" onClick={enter} aria-label="沉浸观看" title="沉浸观看">
          <Expand size={15} /><span>沉浸观看</span>
        </button>
      </div>
      <div className="vg-live-art" ref={inline} />
      <div className="vg-live-foot">
        <p className="vg-live-hint"><Move size={15} />拖动或按方向键，移动涡旋中心</p>
        <p className="vg-live-still">当前浏览器显示作品静帧。</p>
        {!immersive && error}
        <a className="vg-flow-project" href="#zy-parallax">所属项目 · ZY Parallax <ArrowUpRight size={14} /></a>
      </div>
    </div>
    <button className="vg-parameters-toggle" type="button" aria-expanded={parametersOpen} aria-controls={controlsId}
      onClick={() => setParametersOpen(open => !open)}>
      <Settings2 size={15} aria-hidden="true" />流场参数<ChevronDown size={13} aria-hidden="true" />
    </button>
    <FlowControls settings={settings} id={controlsId} />
    <dialog ref={dialog} className="flow-dialog" aria-labelledby="flow-dialog-title"
      onKeyDown={e => {
        if (e.code === 'Space' && !e.repeat && !(e.target as Element).closest('button,input,summary')) {
          e.preventDefault()
          settings.setRunning(!running)
        }
      }}
      onClose={event => {
        if (event.currentTarget !== event.target) return
        inline.current?.append(mount)
        setImmersive(false)
        opener.current?.focus({ preventScroll:true })
      }}>
      <header><h3 id="flow-dialog-title">Vector <em>Bloom</em></h3>
        {immersive && error}
        <div className="flow-dialog-actions">
          <FlowPlayback settings={settings} />{snapshot}
          <ShareLink fragment={settings.share} label="复制流场定格链接" />
          <button type="button" aria-label="退出沉浸观看" onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
      </header>
      <div ref={full} className="flow-dialog-surface" />
      <footer>
        <label className="flow-time">作品时间
          <input type="range" className="art-range" ref={time} min="0" max="60" step=".1" defaultValue="0" aria-label="作品时间，拖动可定格"
            onChange={event => settings.seek(event.target.valueAsNumber)} />
          <output ref={readout} aria-live="off" aria-hidden="true" />
        </label>
        <details><summary><Settings2 size={15} />流场参数</summary>
        {immersive && <FlowControls settings={settings} />}</details></footer>
    </dialog>
    {createPortal(<FluxField running={running} strength={strength} shape={shape} palette={palette} resetKey={resetKey}
      moment={settings.moment} renderStill={settings.renderStill} onTime={immersive ? onTime : undefined} />, mount)}
  </article>
}
