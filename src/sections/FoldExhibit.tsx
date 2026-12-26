import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ArrowUpRight, Orbit, RotateCcw } from 'lucide-react'
import PhaseViewer from '../components/PhaseViewer'
import { phaseViews, sculptureTitles, type PhaseAngle, type Sculpture } from '../data/exhibits'
import { replaceAnchor } from '../lib/anchor'
import { foldLink } from '../lib/galleryLinks'
import ExhibitComparison from './ExhibitComparison'

type Scene = { work: Sculpture; angle: PhaseAngle }
type Props = {
  angle: PhaseAngle; setAngle: (angle: PhaseAngle) => void
  split: number; setSplit: (value: number) => void
  work: Sculpture; setWork: (work: Sculpture) => void
  onDisplay: (scene: Scene | null) => void
}

type Pair = Scene & { key: string; before: string; after: string }

// Decode the actual DOM images while hidden. Keeping the keyed pair mounted
// avoids a second request or a one-frame mismatch when it becomes visible.
function SculpturePair({ pair, pending, ready, failed }: {
  pair: Pair; pending: boolean; ready: (pair: Pair) => void; failed: (pair: Pair) => void
}) {
  const layer = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!pending || !layer.current) return
    let active = true
    const images = Array.from(layer.current.querySelectorAll('img'))
    const fail = () => {
      if (!active) return
      active = false
      failed(pair)
    }
    const timeout = window.setTimeout(fail, 15000)
    void Promise.all(images.map(image => image.decode())).then(() => {
      if (active) ready(pair)
    }, fail).finally(() => window.clearTimeout(timeout))
    return () => { active = false; window.clearTimeout(timeout) }
  }, [pair, pending, ready, failed])
  return <div ref={layer} hidden={pending}>
    <img className="comparison-after" src={pair.after} alt="日冕橙" draggable={false} />
    <img className="comparison-before" src={pair.before} alt="离子紫" draggable={false} />
    <span className="comparison-highlight" aria-hidden="true" style={{ '--mask': 'url("' + pair.before + '")' } as CSSProperties} />
  </div>
}

export default function FoldExhibit({ angle, setAngle, split, setSplit, work, setWork, onDisplay }: Props) {
  const [exploring, setExploring] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const [ready, setReady] = useState<Pair | null>(null)
  const [failed, setFailed] = useState<Pair | null>(null)
  const [attempt, setAttempt] = useState(0)
  const requested = useMemo(() => {
    const index = angle === 'front' ? 0 : 1
    return { work, angle, key:work + '-' + angle + '-' + attempt,
      before:phaseViews('ion', work)[index].src, after:phaseViews('solar', work)[index].src }
  }, [work, angle, attempt])
  const loading = ready?.work !== work || ready.angle !== angle
  const error = loading && failed === requested
  const shown = ready ?? requested
  const pairs = ready ? [ready] : []
  if (loading && !error) pairs.push(requested)
  useLayoutEffect(() => {
    onDisplay(ready)
    return () => onDisplay(null)
  }, [ready, onDisplay])

  return <article className="exhibition-work fold-exhibit" aria-labelledby="fold-title">
    <div className="exhibition-surface fold-surface">
      <ExhibitComparison labels={['离子紫', '日冕橙']} value={split} onChange={setSplit} disabled={!ready} material
        onCommit={value => replaceAnchor(foldLink({ ...shown, split:value }))}>
        {pairs.map(pair => <SculpturePair key={pair.key} pair={pair} pending={pair !== ready} ready={setReady} failed={setFailed} />)}
      </ExhibitComparison>
      <div className="exhibition-title"><span>数字雕塑</span><h3 id="fold-title">折面光场</h3>
        <div className="phase-choices" role="group" aria-label="选择对照雕塑">
          {(['phase','iris'] as const).map(id => <button type="button" key={id} aria-pressed={shown.work === id}
            onClick={() => setWork(id)}>{sculptureTitles[id]}</button>)}
        </div>
      </div>
      <div className="exhibition-switch" role="group" aria-label="折面光场视角">
        {phaseViews('ion').map(view => <button type="button" key={view.id} aria-pressed={shown.angle === view.id}
          onClick={() => setAngle(view.id)}>{view.title}</button>)}
      </div>
      <span className="fold-tone fold-tone-ion">离子紫</span><span className="fold-tone fold-tone-solar">日冕橙</span>
    </div>
    <div className="exhibition-caption">
      {loading ? <div className="fold-feedback" data-error={error} role="status">
        {error ? <>对照图加载失败<button type="button" onClick={() => setAttempt(n => n + 1)}><RotateCcw size={14} />重试</button></> : '正在加载对照图…'}
      </div> : <p>拖动分界线，看冷暖光如何勾出{shown.work === 'phase' ? '孔洞的深度' : '薄片间的空隙'}。</p>}
      <div className="exhibition-links">
        <button type="button" ref={opener} aria-haspopup="dialog" onClick={() => setExploring(true)}><Orbit size={15} />进入三维展台</button>
        <a href="#zy-parallax">所属项目 · ZY Parallax <ArrowUpRight size={14} /></a>
      </div>
    </div>
    {exploring && <PhaseViewer initialAngle={shown.angle} work={shown.work} onClose={() => { setExploring(false); opener.current?.focus({ preventScroll: true }) }} />}
  </article>
}
