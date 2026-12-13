import type { PointerEvent, ReactNode } from 'react'
import './ProjectVisual.css'

// Two fields of engraved lines follow the product lighting. They sit outside
// the screenshot so the product itself always retains its original colours.
function Lines({ reverse = false }: { reverse?: boolean }) {
  return <g transform={reverse ? 'rotate(180 400 245)' : undefined}>
    {Array.from({ length: 33 }, (_, i) =>
      <path key={i} opacity={.34 - i * .008}
        d={'M-50 ' + (52 + 12 * i) + ' Q' + (64 + i * 4) + ' ' + (396 - 2 * i) + ' ' + (375 + i * 6) + ' ' + (100 - 5 * i) + ' T920 270'} />)}
  </g>
}

function tilt(event: PointerEvent<HTMLSpanElement>) {
  if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const surface = event.currentTarget
  const rect = surface.getBoundingClientRect()
  const x = (event.clientX - rect.left) / rect.width - .5
  const y = (event.clientY - rect.top) / rect.height - .5
  surface.style.setProperty('--tilt-y', (x * 7).toFixed(2) + 'deg')
  surface.style.setProperty('--tilt-x', (-y * 6).toFixed(2) + 'deg')
}

export default function ProjectVisual({ children }: { children: ReactNode }) {
  return <span className="project-visual" onPointerMove={tilt} onPointerLeave={e => {
    e.currentTarget.style.removeProperty('--tilt-x')
    e.currentTarget.style.removeProperty('--tilt-y')
  }}>
    <svg aria-hidden="true" className="project-lines" viewBox="0 0 800 490" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor">
      <Lines /><Lines reverse />
    </svg>
    {children}
  </span>
}
