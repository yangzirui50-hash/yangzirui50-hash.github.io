import { Pause, Play, RotateCcw } from 'lucide-react'
import type { CSSProperties } from 'react'

import { phases, describeStage } from '../lib/labSession'

type Props = { stage:number; playing:boolean; toggle:()=>void; seek:(value:number)=>void }

export function Scrub({ stage, seek, plate = false }: Pick<Props, 'stage' | 'seek'> & { plate?:boolean }) {
  const { direction, progress } = describeStage(stage)
  const label = plate ? '左右拖动画面拆解光场' : '创作过程时间轴'
  return <input className="lab-range" type="range" aria-label={label} min="0" max="4000" step="1"
    value={Math.round(stage * 1000)} aria-valuetext={direction.replace(' → ','到') + '，' + progress + '%'}
    onPointerDown={() => seek(stage)} onChange={event => seek(event.target.valueAsNumber / 1000)}
    onKeyDown={event => {
      if (!['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].includes(event.key)) return
      event.preventDefault()
      const direction = ['ArrowLeft','ArrowDown'].includes(event.key) ? -1 : 1
      seek(Math.max(0, Math.min(4, stage + direction * (event.shiftKey ? .01 : .1))))
    }} />
}

export default function ProcessRail({ stage, playing, toggle, seek }: Props) {
  const action = playing ? '暂停创作过程' : stage === 4 ? '重播创作过程' : '播放创作过程'
  const Icon = playing ? Pause : stage === 4 ? RotateCcw : Play
  return <div className="process-rail" role="group" aria-label="光场的五个阶段">
    <button className="process-play" type="button" onClick={toggle} aria-label={action} title={action}>
      <Icon size={18} fill={stage === 4 ? 'none' : 'currentColor'} />
    </button>
    <div className="process-track" style={{ '--stage':(stage * 25) + '%' } as CSSProperties}>
      <div className="process-rule">
        <div aria-hidden="true" className="process-ink"><i /></div>
        <Scrub stage={stage} seek={seek} />
      </div>
      {phases.map(([name], index) => <button key={name} type="button" onClick={() => seek(index)}
        aria-current={Math.floor(stage) === index ? 'step' : undefined} data-done={index <= stage}>
        <i aria-hidden="true" />{name}
      </button>)}
    </div>
  </div>
}
