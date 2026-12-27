import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowDownToLine, ArrowLeftRight, Blend, ChevronsLeftRight, Grid3X3, Layers3, Orbit, Pause, RotateCcw, X } from 'lucide-react'
import ShareLink from '../components/ShareLink'
import { flowLink, flowShapes, type FlowView } from '../lib/galleryLinks'
import { useLabFrame, type Mode } from '../hooks/useLabFrame'
import './FlowLab.css'

const studies = [
  { id:'depth', icon:Layers3, title:'空间层次', from:'等亮线束', to:'分层光场',
    note:'看线束交叉的地方。背面的光暗下来，前面的折线就能一路追下去。' },
  { id:'mesh', icon:Grid3X3, title:'曲面骨架', from:'经纬网格', to:'完整线束',
    note:'横线标出带面的扭转。沿着一根纵线走，看看它在哪里翻到背面。' },
  { id:'tracks', icon:Orbit, title:'粒子轨迹', from:'沿线微光', to:'粒子与光带',
    note:'亮点落在光带的不同轨道上。短短的尾迹标出每颗粒子的前进方向。' },
  { id:'tone', icon:Blend, title:'冷暖光谱', from:'日冕橙', to:'离子紫',
    note:'曲面和光点都在原位。试着只改变冷暖，看看视线先落在哪一折。' },
] as const

type Props = {
  initial: { view: FlowView; mode: string; split: number }
  close: (view?: FlowView) => void
}

export default function FlowLab({ initial, close }: Props) {
  const [mode, setMode] = useState<Mode>(() => studies.find(s => s.id === initial.mode)?.id ?? 'depth')
  const [view, setView] = useState(initial.view)
  const [split, setSplit] = useState(initial.split)
  const [scanning, setScanning] = useState(false)
  const { region, before, after, status } = useLabFrame(view, mode)
  const exit = useRef<HTMLButtonElement>(null)
  const item = studies.find(s => s.id === mode)!
  const swap = mode === 'tone' && view.palette === 'solar'
  const a = swap ? item.to : item.from, b = swap ? item.from : item.to
  const amount = Math.round(view.strength * 100)
  const t = view.moment.time
  const [duration] = useState(() => Math.max(60, Math.ceil(initial.view.moment.time / 60) * 60))

  useEffect(() => { exit.current?.focus({ preventScroll:true }) }, [])
  const sweepStart = useRef(0)
  useEffect(() => {
    if (!scanning) return
    let handle = 0
    const start = performance.now()
    const phase = Math.acos(1 - sweepStart.current / 50)
    function sweep(now: number) {
      const delta = (now - start) / 6800
      if (delta >= 1) {
        setSplit(sweepStart.current)
        setScanning(false)
        return
      }
      setSplit(Math.round(50 - 50 * Math.cos(phase + delta * 2 * Math.PI)))
      handle = requestAnimationFrame(sweep)
    }
    handle = requestAnimationFrame(sweep)
    return () => cancelAnimationFrame(handle)
  }, [scanning])

  function divide(value: number) {
    setScanning(false)
    setSplit(value)
  }
  function reset() {
    setView(initial.view)
    divide(50)
  }
  function share() {
    return flowLink(view) + '&lab=' + mode + '&split=' + split
  }
  return <div className="lab-room">
    <header className="lab-head">
      <h3>Vector <em>Bloom</em><span>创作实验</span></h3>
      <div className="lab-tools">
        <ShareLink fragment={share} onShare={() => setScanning(false)} label="复制实验链接" caption="复制实验链接" />
        <button ref={exit} type="button" className="lab-close" aria-label="关闭创作实验" onClick={() => close()}><X size={21} /></button>
      </div>
    </header>
    <div className="lab-modes" role="group" aria-label="选择创作实验">
      {studies.map(({ id, icon: Icon, title }) => <button key={id} type="button" aria-pressed={mode === id}
        onClick={() => { setMode(id); divide(50) }}><Icon aria-hidden="true" size={17} />{title}</button>)}
    </div>
    <div className="lab-layout">
      <div className="lab-art">
        <div className="lab-plate" data-study={mode} data-status={status} ref={region}
          style={{ '--reveal':split + '%' } as CSSProperties}>
          <canvas aria-hidden="true" ref={after} />
          <canvas aria-hidden="true" ref={before} className="lab-before" />
          <span className="lab-divider" aria-hidden="true"><i><ChevronsLeftRight size={21} /></i></span>
          <input type="range" className="lab-range" aria-label="拖动分界线对照两幅光场" min="0" max="100"
            aria-valuetext={a + ' ' + split + '%，' + b + ' ' + (100 - split) + '%'}
            value={split} onPointerDown={() => setScanning(false)} onChange={e => divide(e.target.valueAsNumber)} />
          {status !== 'ready' && <p className="lab-status" role="status">{status === 'drawing' ? '正在绘制光场…' : '无法生成对照画面，请关闭后重试。'}</p>}
        </div>
        <div className="lab-compare" role="group" aria-label="单幅查看与自动对照">
          <button type="button" aria-pressed={split === 100} onClick={() => divide(split === 100 ? 50 : 100)}><b>A</b>{a}</button>
          <button type="button" className="lab-sweep" disabled={status !== 'ready'} onClick={() => {
            sweepStart.current = split
            setScanning(!scanning)
          }}>{scanning ? <Pause size={15} /> : <ArrowLeftRight size={16} />}{scanning ? '暂停' : '自动对照'}</button>
          <button type="button" aria-pressed={split === 0} onClick={() => divide(split === 0 ? 50 : 0)}>{b}<b>B</b></button>
        </div>
      </div>
      <div className="lab-edit">
        <div className="lab-observe">
          <div className="lab-kicker"><span>同帧对照</span><span>{t.toFixed(1)} s</span></div>
          <h4>{item.title}</h4>
          <p aria-live="polite">{item.note}</p>
          <small>拖动分界线，或点 A、B 看整幅。</small>
        </div>
        <div className="lab-params">
          <div className="lab-shapes" role="group" aria-label="实验形态">
            {flowShapes.map(shape => <button type="button" key={shape.id} aria-pressed={shape.id === view.shape}
              onClick={() => setView({ ...view, shape:shape.id })}>{shape.label}</button>)}
          </div>
          <label><span>涡旋强度</span><input type="range" className="art-range" min="0" max="100" value={amount} aria-label="实验涡旋强度"
            onChange={e => setView({ ...view, strength:e.target.valueAsNumber / 100 })} /><output>{amount}%</output></label>
          <label><span>作品时间</span><input type="range" className="art-range" min="0" step=".1" max={duration} value={t}
            aria-label="实验作品时间" onChange={e => setView({ ...view, moment:{ ...view.moment, time:e.target.valueAsNumber } })} /><output>{t.toFixed(1)} s</output></label>
        </div>
        <div className="lab-apply">
          <button type="button" onClick={reset} title="恢复进入实验时的画面"><RotateCcw size={15} />还原</button>
          <button type="button" onClick={() => close(view)} disabled={status !== 'ready'}><ArrowDownToLine size={16} />将定格带回画廊</button>
        </div>
      </div>
    </div>
  </div>
}
