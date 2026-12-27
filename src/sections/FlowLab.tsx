import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { ArrowDownToLine, ArrowLeftRight, Blend, Camera, ChevronsLeftRight, Crosshair, Play, Waypoints, Grid3X3, Layers3, Orbit, Pause, RotateCcw, X } from 'lucide-react'
import ShareLink from '../components/ShareLink'
import { flowShapes, type FlowView } from '../lib/galleryLinks'
import ProcessRail, { Scrub } from './ProcessRail'
import { labLink, phases, type LabSession } from '../lib/labSession'
import { useLabFrame } from '../hooks/useLabFrame'
import './FlowLab.css'
import './FlowProcess.css'

const studies = [
  { id:'process', icon:Waypoints, title:'创作过程', from:'', to:'', note:'' },
  { id:'depth', icon:Layers3, title:'空间层次', from:'等亮线束', to:'分层光场',
    note:'看线束交叉的地方。背面的光暗下来，前面的折线就能一路追下去。' },
  { id:'mesh', icon:Grid3X3, title:'曲面骨架', from:'经纬网格', to:'完整线束',
    note:'横线标出带面的扭转。沿着一根纵线走，看看它在哪里翻到背面。' },
  { id:'tracks', icon:Orbit, title:'粒子轨迹', from:'沿线微光', to:'粒子与光带',
    note:'选一颗光点，沿弧线看它怎样绕到背面。短尾迹指向它刚刚经过的位置。' },
  { id:'tone', icon:Blend, title:'冷暖光谱', from:'日冕橙', to:'离子紫',
    note:'曲面和光点都在原位。试着只改变冷暖，看看视线先落在哪一折。' },
] as const

type Props = {
  initial:LabSession
  play:boolean
  resumed?:boolean
  snapshot:RefObject<LabSession | null>
  close:(view?:FlowView) => void
  galleryView:() => FlowView
}
type Motion = 'process' | 'sweep' | 'tracks' | null

export default function FlowLab({ initial, close, play, resumed, snapshot, galleryView }: Props) {
  const [session, setSession] = useState(initial)
  const { mode, split, stage, particle, view } = session
  const [motion, setMotion] = useState<Motion>(() => play && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'process' : null)
  const [picking, setPicking] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const { region, before, after, status, nearest, capture } = useLabFrame(session)
  const exit = useRef<HTMLButtonElement>(null)
  const item = studies.find(s => s.id === mode)!
  const swap = mode === 'tone' && view.palette === 'solar'
  const a = swap ? item.to : item.from, b = swap ? item.from : item.to
  const amount = Math.round(view.strength * 100)
  const t = view.moment.time
  const duration = Math.max(60, Math.ceil(t / 60) * 60)
  const process = mode === 'process'
  const index = Math.round(stage)
  const phase = phases[index]
  const scanning = motion === 'sweep'
  const fromA = mode === 'tone' && split === 100
  const transfer = fromA ? '带回' + a : process ? (stage === 4 ? '带回画廊' : '带回最终成图') :
    mode === 'tone' ? '带回' + b : '带回 B 成图'

  useLayoutEffect(() => { snapshot.current = session }, [snapshot, session])
  useEffect(() => { exit.current?.focus({ preventScroll:true }) }, [])
  useEffect(() => {
    if (!motion || status !== 'ready') return
    const start = snapshot.current!
    const angle = Math.acos(1 - start.split / 50)
    let handle = 0, elapsed = 0, last = performance.now(), next = 0
    function tick(now:number) {
      // Avoid redundant full-resolution passes on high-refresh displays.
      if (document.hidden || now < next - 1) {
        if (document.hidden) last = now
        handle = requestAnimationFrame(tick)
        return
      }
      next = Math.max(now, next) + 1000 / 60
      elapsed += Math.min(.09, Math.max(0, (now - last) / 1000))
      last = now
      let done = false
      if (motion === 'sweep') {
        done = elapsed >= 6.8
        const split = done ? start.split : Math.round(50 - 50 * Math.cos(angle + elapsed * 2 * Math.PI / 6.8))
        setSession(s => s.split === split ? s : { ...s, split })
      } else if (motion === 'process') {
        const stage = Math.min(4, start.stage + elapsed / 3.8)
        done = stage === 4
        setSession(s => ({ ...s, stage }))
      } else {
        const time = Math.min(86400, start.view.moment.time + elapsed)
        done = time === 86400
        setSession(s => ({ ...s, view:{ ...s.view, moment:{ ...s.view.moment, time } } }))
      }
      if (done) setMotion(null)
      else handle = requestAnimationFrame(tick)
    }
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
  }, [motion, status, snapshot])

  function pause() { setMotion(null); setPicking(false) }
  function change(patch:Partial<LabSession>) {
    pause()
    setSession(s => ({ ...s, ...patch }))
  }
  function divide(split:number) { change({ split }) }
  function seek(stage:number) { change({ stage }) }
  async function save() {
    pause()
    setFailed(false)
    setSaving(true)
    try {
      const blob = await capture(split)
      if (!blob) throw new Error('No image')
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'Vector-Bloom-' + (process ? phase[1] : mode) + '.png'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return <div className="lab-room" data-mode={mode}>
    <header className="lab-head">
      <h3>Vector <em>Bloom</em><span>{resumed ? '接续实验' : '创作实验'}</span></h3>
      <div className="lab-tools">
        <button type="button" className="lab-save" aria-label="保存当前实验画面为 PNG" title="保存当前实验画面为 PNG"
          disabled={status !== 'ready' || saving} onClick={save}><Camera size={17} /><span>保存 PNG</span></button>
        {failed && <span className="lab-alert" role="alert">暂时无法保存，请重试。</span>}
        <ShareLink fragment={() => labLink(session)} onShare={pause} label="复制实验链接" caption="复制实验链接" />
        <button ref={exit} type="button" className="lab-close" aria-label="关闭创作实验" onClick={() => close()}><X size={21} /></button>
      </div>
    </header>
    <div className="lab-modes" role="group" aria-label="选择创作实验">
      {studies.map(({ id, icon: Icon, title }) => <button key={id} data-mode={id} type="button" aria-pressed={mode === id}
        onClick={() => { if (mode !== id) change({ mode:id, split:50 }) }}>
        <Icon aria-hidden="true" size={17} />{title}</button>)}
    </div>
    <div className="lab-layout">
      <div className="lab-art">
        <div className="lab-plate" data-study={mode} data-status={status} ref={region}
          style={{ '--reveal':split + '%' } as CSSProperties}>
          <canvas aria-hidden="true" ref={after} />
          <canvas aria-hidden="true" ref={before} className="lab-before" />
          {process ? <>
            <div className="process-title" aria-hidden="true"><b>0{index + 1}</b> / 05 <span>{phase[1]}</span></div>
            <Scrub stage={stage} seek={seek} plate />
          </> : picking ? <button type="button" className="lab-pick" aria-label="点击画面选择最近的粒子"
            onClick={e => {
              const r = e.currentTarget.getBoundingClientRect()
              change({ particle:e.detail ? nearest(e.clientX, e.clientY) : nearest(r.left + r.width / 2, r.top + r.height / 2) })
            }}><span>点选画面中的一颗光点</span></button> : <>
            <span className="lab-divider" aria-hidden="true"><i><ChevronsLeftRight size={21} /></i></span>
            <input type="range" className="lab-range" aria-label="拖动分界线对照两幅光场" min="0" max="100"
              aria-valuetext={a + ' ' + split + '%，' + b + ' ' + (100 - split) + '%'}
              value={split} onPointerDown={pause} onChange={e => divide(e.target.valueAsNumber)} />
          </>}
          {status !== 'ready' && <p className="lab-status" role="status">{status === 'drawing' ? '正在绘制光场…' : '无法生成光场，请关闭后重试。'}</p>}
        </div>
        {process ? <ProcessRail stage={stage} playing={motion === 'process'} seek={seek} toggle={() => {
          if (stage === 4) seek(0)
          setMotion(motion ? null : 'process')
        }} /> : <div className="lab-compare" role="group" aria-label="单幅查看与自动对照">
          <button type="button" aria-pressed={split === 100} onClick={() => divide(split === 100 ? 50 : 100)}><b>A</b>{a}</button>
          <button type="button" className="lab-sweep" disabled={status !== 'ready'} onClick={() => {
            setPicking(false)
            setMotion(scanning ? null : 'sweep')
          }}>{scanning ? <Pause size={15} /> : <ArrowLeftRight size={16} />}{scanning ? '暂停' : '自动对照'}</button>
          <button type="button" aria-pressed={split === 0} onClick={() => divide(split === 0 ? 50 : 0)}>{b}<b>B</b></button>
        </div>}
      </div>
      <div className="lab-edit">
        <div className="lab-observe">
          <div className="lab-kicker"><span>{process ? '创作过程' : '同帧对照'}</span><span>{process ? '0' + (index + 1) + ' / 05' : t.toFixed(1) + ' s'}</span></div>
          <h4>{process ? phase[2] : item.title}</h4>
          <p aria-live="polite">{process ? phase[3] : item.note}</p>
          {mode === 'tracks' ? <div className="lab-tracking">
            <output>#{String(particle + 1).padStart(3, '0')}</output>
            <button type="button" aria-pressed={picking} onClick={() => { setMotion(null); setPicking(!picking) }}>
              <Crosshair size={15} />{picking ? '取消' : '选取粒子'}</button>
            <button type="button" onClick={() => change({ particle:(particle + 37) % 188 })}>换一颗</button>
            <button type="button" onClick={() => { setPicking(false); setMotion(motion === 'tracks' ? null : 'tracks') }}>
              {motion === 'tracks' ? <Pause size={15} /> : <Play size={15} />}{motion === 'tracks' ? '暂停' : '追踪'}</button>
          </div> : <small>{process ? '左右拖动画面，或点下方节点逐步查看。' : '拖动分界线，或点 A、B 看整幅。'}</small>}
        </div>
        <div className="lab-params">
          <div className="lab-shapes" role="group" aria-label="实验形态">
            {flowShapes.map(shape => <button type="button" key={shape.id} aria-pressed={shape.id === view.shape}
              onClick={() => change({ view:{ ...view, shape:shape.id } })}>{shape.label}</button>)}
          </div>
          <label><span>涡旋强度</span><input type="range" className="art-range" min="0" max="100" value={amount} aria-label="实验涡旋强度"
            onChange={e => change({ view:{ ...view, strength:e.target.valueAsNumber / 100 } })} /><output>{amount}%</output></label>
          <label><span>作品时间</span><input type="range" className="art-range" min="0" step=".1" max={duration} value={t}
            aria-label="实验作品时间" onChange={e => change({ view:{ ...view, moment:{ ...view.moment, time:e.target.valueAsNumber } } })} /><output>{t.toFixed(1)} s</output></label>
        </div>
        <div className="lab-apply">
          <button type="button" onClick={() => change(initial)} title="恢复进入实验时的模式、画面和进度"><RotateCcw size={15} />还原</button>
          {resumed && <button type="button" className="lab-reload" title="保留当前实验设置，载入画廊中的画面"
            onClick={() => change({ view:galleryView() })}>载入画廊</button>}
          <button type="button" onClick={() => close(fromA ? { ...view, palette:swap ? 'ion' : 'solar' } : view)}
            disabled={status !== 'ready'}><ArrowDownToLine size={16} />{transfer}</button>
        </div>
      </div>
    </div>
  </div>
}
