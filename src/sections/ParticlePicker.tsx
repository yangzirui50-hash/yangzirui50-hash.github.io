import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import type { Point } from '../hooks/useLabFrame'

type Props = {
  points:Point[]
  particle:number
  select:(id:number) => void
  cancel:() => void
}

export default function ParticlePicker({ points, particle, select, cancel }:Props) {
  const [hover, setHover] = useState<Point | null>(null)
  const [missed, setMissed] = useState(false)
  const pointer = useRef({ x:0, y:0, touch:false })
  const chosen = points.find(p => p.id === particle)
  function hit(target:HTMLElement, x:number, y:number, touch:boolean) {
    const r = target.getBoundingClientRect()
    let best = (touch ? 24 : 14) ** 2
    let result:Point | null = null
    for (const p of points) {
      const d = (p.x*r.width + r.left - x) ** 2 + (p.y*r.height + r.top - y) ** 2
      if (d < best) { result = p; best = d }
    }
    return result
  }
  function preview(e:PointerEvent<HTMLButtonElement>) {
    if (e.pointerType === 'touch') return
    const next = hit(e.currentTarget, e.clientX, e.clientY, false)
    if (next) setMissed(false)
    setHover(next)
  }
  function key(e:KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'Escape') { e.preventDefault(); cancel(); return }
    if (!['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)) return
    e.preventDefault()
    const origin = hover ?? chosen
    if (!origin) return
    const horizontal = e.key === 'ArrowRight' || e.key === 'ArrowLeft'
    const sign = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
    let best = Infinity, next = origin
    for (const p of points) {
      const x = (p.x - origin.x)*e.currentTarget.clientWidth
      const y = (p.y - origin.y)*e.currentTarget.clientHeight
      const distance = (horizontal ? x : y)*sign
      if (distance <= 1) continue
      const cost = distance + Math.abs(horizontal ? y : x)*2
      if (cost < best) { best = cost; next = p }
    }
    setMissed(false)
    setHover(next)
  }
  return <button type="button" className="lab-pick" autoFocus
    aria-label="点亮点选取粒子，方向键预选，回车确认，Esc 取消" onKeyDown={key}
    onPointerMove={preview} onPointerLeave={() => setHover(null)}
    onPointerDown={e => { pointer.current = { x:e.clientX, y:e.clientY, touch:e.pointerType === 'touch' } }}
    onClick={e => {
      const { x, y, touch } = pointer.current
      if (e.detail && Math.hypot(e.clientX - x, e.clientY - y) > 10) return
      const pick = e.detail ? hit(e.currentTarget, e.clientX, e.clientY, touch) : hover ?? chosen
      if (pick) select(pick.id)
      else { setHover(null); setMissed(true) }
    }}>
    <svg aria-hidden="true" width="100%" height="100%">
      {points.map(p => <circle key={p.id} cx={p.x*100 + '%'} cy={p.y*100 + '%'} r="1.65" />)}
    </svg>
    {hover && <i style={{ left:hover.x*100+'%', top:hover.y*100+'%' } as CSSProperties} />}
    <span role="status">{missed ? '附近没有光点，请点亮点再试' : hover
      ? '确认选择 #' + String(hover.id + 1).padStart(3,'0') : '点选亮点，或用方向键预选'}</span>
  </button>
}
