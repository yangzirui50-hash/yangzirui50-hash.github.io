import { useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, ChevronDown, Expand, Move, Pause, Play, RotateCcw, Settings2, X } from 'lucide-react'
import FluxField from '../components/FluxField'
import { palettes, usePalette } from '../hooks/usePalette'
import type { useFlowSettings } from '../hooks/useFlowSettings'

type Settings = ReturnType<typeof useFlowSettings>

function FlowControls({ settings, id }: { settings: Settings; id?: string }) {
  const { strength, setStrength, reset } = settings
  const { palette, setPalette } = usePalette()
  const uid = useId()
  const percent = Math.round(strength * 100)
  return <div className="vg-live-controls" id={id}>
    <div className="vg-intensity">
      <label htmlFor={uid}>涡旋强度</label>
      <input id={uid} type="range" min="0" max="100" step="1" value={percent}
        aria-valuetext={percent + '%'} onChange={event => setStrength(Number(event.target.value) / 100)} />
      <output htmlFor={uid}>{percent}%</output>
    </div>
    <fieldset className="vg-palette"><legend className="sr-only">流场与全站色彩主题</legend>
      {palettes.map(item => <label key={item.id} className="vg-palette-option" data-tone={item.id} title={'全站切换为' + item.name}>
        <input type="radio" name={uid + '-palette'} value={item.id} checked={palette === item.id} onChange={() => setPalette(item.id)} />
        <span className="vg-swatch" aria-hidden="true" />{item.name}
      </label>)}
    </fieldset>
    <button type="button" className="vg-live-reset" title="还原流场形态和强度" onClick={reset}><RotateCcw size={15} />还原</button>
  </div>
}

function FlowPlayback({ settings }: { settings: Settings }) {
  return <button className="flow-play" type="button" onClick={() => settings.setRunning(!settings.running)}>
    {settings.running ? <Pause size={15} /> : <Play size={15} />}{settings.running ? '暂停流场' : '播放流场'}
  </button>
}

export default function FlowExhibit({ settings }: { settings: Settings }) {
  const { running, strength, resetKey } = settings
  const { palette } = usePalette()
  const inline = useRef<HTMLDivElement>(null)
  const full = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const [immersive, setImmersive] = useState(false)
  const [parametersOpen, setParametersOpen] = useState(false)
  const controlsId = useId()
  const [mount] = useState(() => {
    const node = document.createElement('div')
    node.className = 'flow-canvas-mount'
    return node
  })
  // Moving this host keeps the simulation, including its pointer field and clock, intact.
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

  return <article className="vg-live" aria-labelledby="vg-live-name" data-palette={palette}
    data-running={running} data-parameters-open={parametersOpen}>
    <div className="vg-live-stage">
      <div className="vg-live-title"><span>实时生成艺术</span><h3 id="vg-live-name">Vector <em>Bloom</em></h3></div>
      <div className="vg-live-actions">
        <button ref={opener} type="button" aria-haspopup="dialog" onClick={enter}><Expand size={15} />沉浸观看</button>
        <FlowPlayback settings={settings} />
      </div>
      <div className="vg-live-art" ref={inline} />
      <div className="vg-live-foot"><p className="vg-live-hint"><Move size={15} />拖动或按方向键，移动涡旋中心。</p>
        <p className="vg-live-still">当前浏览器显示作品静帧。</p>
        <a className="vg-flow-project" href="#zy-parallax">所属项目 · ZY Parallax <ArrowUpRight size={14} /></a>
      </div>
    </div>
    <button className="vg-parameters-toggle" type="button" aria-expanded={parametersOpen} aria-controls={controlsId}
      onClick={() => setParametersOpen(open => !open)}>
      <Settings2 size={15} aria-hidden="true" />流场参数<ChevronDown size={13} aria-hidden="true" />
    </button>
    <FlowControls settings={settings} id={controlsId} />
    <dialog ref={dialog} className="flow-dialog" aria-labelledby="flow-dialog-title"
      onClose={() => { inline.current?.append(mount); setImmersive(false); opener.current?.focus({ preventScroll:true }) }}>
      <header><h3 id="flow-dialog-title">Vector <em>Bloom</em></h3>
        <div className="flow-dialog-actions"><FlowPlayback settings={settings} />
          <button type="button" aria-label="退出沉浸观看" onClick={() => dialog.current?.close()}><X size={20} />退出</button>
        </div>
      </header>
      <div ref={full} className="flow-dialog-surface" />
      <footer><details><summary><Settings2 size={15} />流场参数</summary>
        {immersive && <FlowControls settings={settings} />}</details></footer>
    </dialog>
    {createPortal(<FluxField running={running} strength={strength} palette={palette} resetKey={resetKey} />, mount)}
  </article>
}
