import { useId, useRef, useState } from 'react'
import { Expand, Play } from 'lucide-react'
import VaultCaseLink from '../components/VaultCaseLink'
import { vaultViews } from '../data/exhibits'
import { mtg } from '../data/mtg'
import { replaceAnchor } from '../lib/anchor'
import { printLink } from '../lib/galleryLinks'
import VaultPrints from './VaultPrints'
import VaultViewer from './VaultViewer'

type Props = { selected: number; select: (index: number) => void; split: number; setSplit: (value: number) => void }

export default function PrintExhibit({ selected, select, split, setSplit }: Props) {
  const uid = useId()
  const view = vaultViews[selected]
  const trigger = useRef<HTMLButtonElement | null>(null)
  const [viewer, setViewer] = useState<'gallery' | 'guide' | null>(null)

  function open(mode: 'gallery' | 'guide', button: HTMLButtonElement) {
    trigger.current = button
    setViewer(mode)
  }

  return <article className="exhibition-work print-exhibit" aria-labelledby={uid}>
    <div className="exhibition-surface print-surface" data-view={view.id}>
      <div className="exhibition-title">
        <span>MTG Vault · {'src' in view ? '示例账本' : '卡面比较'}</span>
        <h3 id={uid}>{'src' in view ? view.title : '印次之间'}</h3>
      </div>
      <div className="exhibition-switch" role="group" aria-label="卡面比较方式">
        {vaultViews.slice(0, 2).map((item, index) => <button key={item.id} type="button"
          aria-pressed={index === selected} onClick={() => select(index)}>{item.title}</button>)}
      </div>
      <div className="print-panel">
        {'src' in view ? <button type="button" className="print-preview" aria-haspopup="dialog"
          aria-label={'放大查看' + view.title} onClick={event => open('guide', event.currentTarget)}>
          <picture>
            <source media="(max-width: 640px)" srcSet={view.mobile} />
            <img src={view.src} alt={view.alt} width={view.width} height={view.height} decoding="async" />
          </picture>
          <span><Expand size={14} aria-hidden="true" />放大查看</span>
        </button> : <VaultPrints paired={view.id === 'pair'} split={split} onChange={setSplit}
          onCommit={value => replaceAnchor(printLink({ selected, split:value }))} />}
      </div>
    </div>
    <div className="exhibition-caption">
      <p aria-live="polite">{view.detail}</p>
      <div className="print-actions">
        <button className="print-film" type="button" aria-haspopup="dialog" onClick={event => open('gallery', event.currentTarget)}>
          <span className="print-reel">
            <img src={mtg.galleryPoster} width="80" height="45" loading="lazy" alt="" />
            <Play size={15} fill="currentColor" aria-hidden="true" />
          </span>
          <span>播放卡册短片<small>藏于光中 · 00:48</small></span>
        </button>
        <VaultCaseLink from={printLink({ selected, split })} />
      </div>
    </div>
    {viewer && <VaultViewer initial={viewer} initialStep={view.id === 'pnl' ? 3 : 0} onClose={() => {
      setViewer(null)
      trigger.current?.focus({ preventScroll:true })
    }} />}
  </article>
}
