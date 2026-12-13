import { useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, Camera, ChevronDown, Expand, Move, Pause, Play, RotateCcw, Settings2, X } from 'lucide-react'
import FluxField from '../components/FluxField'
import { palettes, usePalette } from '../hooks/usePalette'
import { flowShapes, type useFlowSettings } from '../hooks/useFlowSettings'

type Settings = ReturnType<typeof useFlowSettings>

function FlowControls({ settings, id }: { settings: Settings; id?: string }) {
  const { strength, shape, setShape, setStrength, reset } = settings
  const { palette, setPalette } = usePalette()
  const uid = useId()
  const percent = Math.round(strength * 100)
  return <div className="vg-live-controls" id={id}>
    <div className="flow-shapes" role="group" aria-label="流场形态">
      {flowShapes.map(({ id, label }) =>
        <button key={id} type="button" aria-pressed={shape === id} onClick={() => setShape(id)}>{label}</button>)}
    </div>
    <div className="vg-intensity">
      <label htmlFor={uid}>涡旋强度</label>
      <input id={uid} type="range" min="0" max="100" step="1" value={percent}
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
    canvas.toBlob(blob => {
      if (!blob) { setSaveError(true); return }
      const link = document.createElement('a')
      link.download = 'ZY-Vector-Bloom-' + shape + '-' + palette + '-' + Date.now() + '.png'
      link.href = URL.createObjectURL(blob)
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 15000)
    }, 'image/png')
  }
  const snapshot = <button type="button" className="flow-save" onClick={capture} title="保存这一帧为 PNG" aria-label="保存这一帧为 PNG">
    <Camera size={17} aria-hidden="true" />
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
      onClose={() => { inline.current?.append(mount); setImmersive(false); opener.current?.focus({ preventScroll:true }) }}>
      <header><h3 id="flow-dialog-title">Vector <em>Bloom</em></h3>
        {immersive && error}
        <div className="flow-dialog-actions">
          <FlowPlayback settings={settings} />{snapshot}
          <button type="button" aria-label="退出沉浸观看" onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
      </header>
      <div ref={full} className="flow-dialog-surface" />
      <footer><details><summary><Settings2 size={15} />流场参数</summary>
        {immersive && <FlowControls settings={settings} />}</details></footer>
    </dialog>
    {createPortal(<FluxField running={running} strength={strength} shape={shape} palette={palette} resetKey={resetKey} />, mount)}
  </article>
}
