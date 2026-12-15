import ExhibitComparison from './ExhibitComparison'
import './VaultPrints.css'

const editions = [
  { number: '275', name: '标准边框', image: '/media/mtg-275.webp' },
  { number: '362', name: '无边框', image: '/media/mtg-362.webp' },
] as const

function Label({ number, name }: typeof editions[number]) {
  return <span className="print-edition">
    <span>{name}</span>
    <strong>2XM <b>#{number}</b></strong>
  </span>
}

type Props = {
  paired?: boolean
  split: number
  onChange: (split: number) => void
  onCommit?: (split: number) => void
}

export default function VaultPrints({ paired, split, onChange, onCommit }: Props) {
  if (paired) return <div className="print-both">
    {editions.map(item => <figure key={item.number}>
      <img src={item.image} width="182" height="254" alt={'蛋白玛珂 · ' + item.name} />
      <figcaption><Label {...item} /></figcaption>
    </figure>)}
  </div>

  const [left, right] = editions
  return <div className="print-pair">
    <Label {...left} />
    <ExhibitComparison labels={['2XM #275 标准边框', '2XM #362 无边框']} value={split} onChange={onChange} onCommit={onCommit}>
      <img className="comparison-after" src={right.image} alt="蛋白玛珂 · 2XM #362 无边框" draggable={false} />
      <img className="comparison-before" src={left.image} alt="蛋白玛珂 · 2XM #275 标准边框" draggable={false} />
    </ExhibitComparison>
    <Label {...right} />
  </div>
}
