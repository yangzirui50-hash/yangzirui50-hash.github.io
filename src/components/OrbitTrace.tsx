import { useId } from 'react'

// A small number of SVG paths instead of a second continuous render loop.
// Group the stars by brightness and keep the sky deterministic between renders.
function points(group: number) {
  const frac = (i: number) => { const v = Math.sin(i * 13.795) * 5428.13; return v - Math.floor(v) }
  let d = ''
  for (let i = 0; i < [440, 160, 38][group]; i++) {
    const seed = group * 2000 + i * 4
    const x = 230 + 1350 * Math.sqrt(frac(seed + 1))
    const y = 324 - (x - 985) * .21 + (frac(seed + 2) + frac(seed + 3) - 1) * 415
    if (y > 18 && y < 574) d += 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'h.01'
  }
  return d
}
const dust = [0, 1, 2].map(points)
const arcs = [
  'M188 568 C540 560 1564 422 1518 112 C1484 -128 664 217 693 403 C717 548 1230 389 1611 117',
  'M332 585 C591 505 1548 392 1501 87 C1457 -120 666 208 669 363 C672 519 1220 422 1582 210',
  'M450 77 C708 -17 1623 330 1508 483 C1423 593 635 435 561 200',
]
export default function OrbitTrace() {
  const id = useId()
  return <svg className="orbit-trace" viewBox="0 0 1600 600" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="1" y2=".36">
        <stop offset="0" stopColor="var(--signal-secondary)" stopOpacity="0" />
        <stop offset=".38" stopColor="var(--signal)" stopOpacity=".65" />
        <stop offset=".58" stopColor="var(--tip)" stopOpacity=".95" />
        <stop offset="1" stopColor="var(--glint)" stopOpacity=".5" />
      </linearGradient>
    </defs>
    <g fill="none" stroke={'url(#' + id + ')'}>
      {arcs.map((d,i) => <path key={i} d={d} strokeWidth={i === 1 ? 1.3 : .85}
        opacity={[.55, .4, .29][i]} strokeDasharray={i === 1 ? '1 6' : undefined} />)}
    </g>
    <g className="orbit-dust" fill="none" strokeLinecap="round">
      {dust.map((d,i) => <path key={i} d={d} strokeWidth={[1.15, 1.7, 2.3][i]} opacity={[.29,.56,.85][i]}
        stroke={['var(--accent)','var(--accent)','var(--soft-ink)'][i]} />)}
    </g>
    {[[762,215,5],[1312,50,4],[1441,384,5],[836,450,3]].map(([x,y,r]) =>
      <g className="orbit-star" key={x} transform={'translate('+x+' '+y+')'}>
        <path d="M-1 0 Q0 0 0 -1 Q0 0 1 0 Q0 0 0 1 Q0 0 -1 0" fill="currentColor" transform={'scale('+ r*1.7 +')'}/>
        <circle r={r/3} fill="white"/>
      </g>)}
  </svg>
}
