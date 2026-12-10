import { useRef, useState } from 'react'
import { ArrowUpRight, Orbit } from 'lucide-react'
import PhaseViewer from '../components/PhaseViewer'
import { phaseViews, type PhaseAngle } from '../data/exhibits'
import ExhibitComparison from './ExhibitComparison'

type Props = { angle: PhaseAngle; setAngle: (angle: PhaseAngle) => void; split: number; setSplit: (value: number) => void }

export default function FoldExhibit({ angle, setAngle, split, setSplit }: Props) {
  const [exploring, setExploring] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const index = angle === 'front' ? 0 : 1
  return <article className="exhibition-work fold-exhibit" aria-labelledby="fold-title">
    <div className="exhibition-surface fold-surface">
      <ExhibitComparison before={phaseViews('ion')[index].src} after={phaseViews('solar')[index].src}
        labels={['离子紫', '日冕橙']} value={split} onChange={setSplit} material />
      <div className="exhibition-title"><span>数字雕塑</span><h3 id="fold-title">折面光场</h3></div>
      <div className="exhibition-switch" role="group" aria-label="折面光场视角">
        {phaseViews('ion').map(view => <button type="button" key={view.id} aria-pressed={angle === view.id}
          onClick={() => setAngle(view.id)}>{view.title}</button>)}
      </div>
      <span className="fold-tone fold-tone-ion">离子紫</span><span className="fold-tone fold-tone-solar">日冕橙</span>
    </div>
    <div className="exhibition-caption">
      <p>拖动分界线，对照同一曲面在两种光色下的反射。</p>
      <div className="exhibition-links">
        <button type="button" ref={opener} aria-haspopup="dialog" onClick={() => setExploring(true)}><Orbit size={15} />进入三维展台</button>
        <a href="#zy-parallax">所属项目 · ZY Parallax <ArrowUpRight size={14} /></a>
      </div>
    </div>
    {exploring && <PhaseViewer initialAngle={angle} onClose={() => { setExploring(false); opener.current?.focus({ preventScroll: true }) }} />}
  </article>
}
