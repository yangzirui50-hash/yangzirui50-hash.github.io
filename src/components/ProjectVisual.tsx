import type { PointerEvent, ReactNode } from 'react'
import type { Palette } from '../hooks/usePalette'
import './ProjectVisual.css'

// The linework is static. Only the two planes above it move with the pointer.
const engraving = Array.from({ length: 48 }, (_, i) => (
  <path key={i} opacity={.52 - i * .009}
    d={`M-100 ${406 - 5 * i} C130 ${116 - 8 * i} 316 ${694 - 5 * i} 530 ${184 + i * 5} S830 ${46 + i * 6} 975 ${230 + i * 12}`} />
))

function tilt(event: PointerEvent<HTMLSpanElement>) {
  if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const surface = event.currentTarget
  const rect = surface.getBoundingClientRect()
  surface.style.setProperty('--mx', ((event.clientX - rect.left) / rect.width - .5).toFixed(3))
  surface.style.setProperty('--my', ((event.clientY - rect.top) / rect.height - .5).toFixed(3))
}

type Props = { children: ReactNode; scene?: 'vault' | Palette }

export default function ProjectVisual({ children, scene }: Props) {
  return <span className="project-visual" data-scene={scene} onPointerMove={tilt} onPointerLeave={e => {
    e.currentTarget.style.removeProperty('--mx')
    e.currentTarget.style.removeProperty('--my')
  }}>
    <svg aria-hidden="true" className="project-lines" viewBox="0 0 800 490" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor">
      <g>{engraving}</g><g transform="rotate(180 400 245)">{engraving}</g>
    </svg>
    {children}
    {scene === 'vault' && <span className="case-pair" aria-hidden="true">
      <img src="/media/mtg-275.webp" width="182" height="254" loading="lazy" alt="" />
      <img src="/media/mtg-362.webp" width="182" height="254" loading="lazy" alt="" />
    </span>}
    {scene && scene !== 'vault' && <span className="case-phone" aria-hidden="true">
      <img src={scene === 'ion' ? '/media/zy-gallery-ion.webp' : '/media/zy-gallery-solar.webp'}
        width="390" height="715" loading="lazy" alt="" />
    </span>}
  </span>
}
