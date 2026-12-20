import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import './ProjectVisual.css'

// The linework stays still as the foreground layers move with the pointer.
const engraving = Array.from({ length: 48 }, (_, i) => (
  <path key={i} opacity={.52 - i * .009}
    d={`M-100 ${406 - 5 * i} C130 ${116 - 8 * i} 316 ${694 - 5 * i} 530 ${184 + i * 5} S830 ${46 + i * 6} 975 ${230 + i * 12}`} />
))

type Props = { children: ReactNode; scene?: 'vault' | 'site' }

export default function ProjectVisual({ children, scene }: Props) {
  const layers = useRef<HTMLSpanElement>(null)
  const pointer = useRef({ x:0, y:0, last:-Infinity, frame:0 })
  useEffect(() => {
    const input = pointer.current
    return () => cancelAnimationFrame(input.frame)
  }, [])

  function tilt(event: PointerEvent<HTMLSpanElement>) {
    if (event.pointerType !== 'mouse') return
    const input = pointer.current
    input.x = event.clientX
    input.y = event.clientY
    if (input.frame || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const surface = event.currentTarget
    function paint(now: number) {
      if (now - input.last < 1000 / 60 - 1) {
        input.frame = requestAnimationFrame(paint)
        return
      }
      input.frame = 0
      input.last = now
      const rect = surface.getBoundingClientRect()
      if (!rect.width || !rect.height || !layers.current) return
      // Scope the variables to the foreground. The static SVG has 96 paths.
      layers.current.style.setProperty('--mx', ((input.x - rect.left) / rect.width - .5).toFixed(3))
      layers.current.style.setProperty('--my', ((input.y - rect.top) / rect.height - .5).toFixed(3))
    }
    input.frame = requestAnimationFrame(paint)
  }
  function reset() {
    cancelAnimationFrame(pointer.current.frame)
    pointer.current.frame = 0
    layers.current?.style.removeProperty('--mx')
    layers.current?.style.removeProperty('--my')
  }
  return <span className="project-visual" data-scene={scene} onPointerMove={tilt} onPointerLeave={reset}>
    <svg aria-hidden="true" className="project-lines" viewBox="0 0 800 490" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor">
      <g>{engraving}</g><g transform="rotate(180 400 245)">{engraving}</g>
    </svg>
    <span className="project-layers" ref={layers}>
      {children}
      {scene === 'vault' && <span className="case-pair" aria-hidden="true">
        <img src="/projects/mtg-vault/media/classic/lea-39-thumb.webp" width="300" height="418" loading="lazy" alt="" />
        <img src="/projects/mtg-vault/media/classic/lea-174-thumb.webp" width="300" height="418" loading="lazy" alt="" />
      </span>}
    </span>
  </span>
}
