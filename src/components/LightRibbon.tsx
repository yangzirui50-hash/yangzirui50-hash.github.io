import { useId } from 'react'

const trails = Array.from({length:94}, (_, i) => {
  const u = i / 93
  const curl = Math.sin(u * Math.PI * 1.4 + .5)
  const rise = 144 * Math.cos(5.14 * u)
  return [
    'M-40 ' + (268 - u * 114),
    'C220 ' + (360 - u * 410) + ' 302 ' + (116 + u * 319) + ' 483 ' + (179 - curl * 96),
    'S709 ' + (6 + rise) + ' 792 ' + (146 + 126 * curl),
    'S984 ' + (438 - 480 * u) + ' 1140 ' + (78 - rise),
  ].join(' ')
})

export default function LightRibbon() {
  const id = useId()
  return <svg viewBox="0 0 1050 360" preserveAspectRatio="none" aria-hidden="true" className="light-ribbon">
    <defs>
      <linearGradient id={id} x1="0" x2="1">
        <stop offset="0" stopColor="var(--signal-secondary)" stopOpacity="0" />
        <stop offset=".34" stopColor="var(--signal-secondary)" stopOpacity=".54" />
        <stop offset=".53" stopColor="var(--glint)" />
        <stop offset=".67" stopColor="var(--signal)" />
        <stop offset=".89" stopColor="var(--tip)" />
        <stop offset="1" stopColor="var(--signal-secondary)" stopOpacity=".45" />
      </linearGradient>
    </defs>
    <g stroke={'url(#' + id + ')'} fill="none">
      {trails.map((d, i) => <path key={i} d={d} strokeWidth={i % 21 === 0 ? 1.36 : .74}
        opacity={.36 + .38 * Math.cos(i * .105) ** 2} />)}
    </g>
  </svg>
}
