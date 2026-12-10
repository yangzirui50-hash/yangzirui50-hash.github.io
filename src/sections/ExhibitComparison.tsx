import { ChevronsLeftRight } from 'lucide-react'
import type { CSSProperties } from 'react'

type Props = {
  before: string
  after: string
  labels: readonly [string, string]
  value: number
  onChange: (value: number) => void
  material?: boolean
}

export default function ExhibitComparison({ before, after, labels, value, onChange, material = false }: Props) {
  return <div className={`exhibit-comparison ${material ? 'comparison-material' : 'comparison-print'}`}
    style={{ '--split': value + '%', '--mask': `url("${before}")` } as CSSProperties}
    onPointerMove={event => {
      if (!material || event.pointerType !== 'mouse') return
      const target = event.currentTarget
      const rect = target.getBoundingClientRect()
      target.style.setProperty('--light-x', (event.clientX - rect.left) + 'px')
      target.style.setProperty('--light-y', (event.clientY - rect.top) + 'px')
    }}>
    <img className="comparison-after" src={after} alt={labels[1]} draggable={false} />
    <img className="comparison-before" src={before} alt={labels[0]} draggable={false} />
    {material && <span className="comparison-highlight" aria-hidden="true" />}
    <span className="comparison-seam" aria-hidden="true"><i><ChevronsLeftRight size={16} /></i></span>
    <input className="comparison-range" type="range" min="0" max="100" step="1" value={value}
      aria-label={labels.join('与') + '的对照分界'}
      aria-valuetext={`${labels[0]}占 ${value}%，${labels[1]}占 ${100-value}%`}
      onChange={event => onChange(Number(event.target.value))} />
  </div>
}
