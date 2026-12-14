import { ChevronsLeftRight } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'

type Props = {
  labels: readonly [string, string]
  value: number
  onChange: (value: number) => void
  onCommit?: (value: number) => void
  material?: boolean
  disabled?: boolean
  children: ReactNode
}

export default function ExhibitComparison({ children, labels, value, onChange, onCommit, material = false, disabled }: Props) {
  return <div className={`exhibit-comparison ${material ? 'comparison-material' : 'comparison-print'}`}
    style={{ '--split': value + '%' } as CSSProperties}
    onPointerMove={event => {
      if (!material || event.pointerType !== 'mouse') return
      const target = event.currentTarget
      const rect = target.getBoundingClientRect()
      target.style.setProperty('--light-x', (event.clientX - rect.left) + 'px')
      target.style.setProperty('--light-y', (event.clientY - rect.top) + 'px')
    }}>
    {children}
    {!disabled && <span className="comparison-seam" aria-hidden="true"><i><ChevronsLeftRight size={16} /></i></span>}
    <input className="comparison-range" type="range" min="0" max="100" step="1" value={value} disabled={disabled}
      aria-label={labels.join('与') + '的对照分界'}
      aria-valuetext={`${labels[0]}占 ${value}%，${labels[1]}占 ${100-value}%`}
      onPointerUp={event => onCommit?.(event.currentTarget.valueAsNumber)}
      onKeyUp={event => onCommit?.(event.currentTarget.valueAsNumber)}
      onChange={event => onChange(Number(event.target.value))} />
  </div>
}
