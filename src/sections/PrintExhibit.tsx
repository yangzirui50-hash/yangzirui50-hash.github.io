import { useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, Expand, Minus, Plus, X } from 'lucide-react'
import { vaultViews } from '../data/exhibits'
import { replaceAnchor } from '../lib/anchor'
import { printLink } from '../lib/galleryLinks'
import ExhibitComparison from './ExhibitComparison'

type Props = { selected: number; select: (index: number) => void; split: number; setSplit: (value: number) => void }

export default function PrintExhibit({ selected, select, split, setSplit }: Props) {
  const uid = useId()
  const view = vaultViews[selected]
  const inspector = useRef<HTMLDialogElement>(null)
  const imageViewport = useRef<HTMLDivElement>(null)
  const returnTo = useRef<HTMLButtonElement | null>(null)
  const viewOriginal = useRef<HTMLButtonElement>(null)
  const press = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const [inspecting, setInspecting] = useState(false)
  const [zoomed, setZoomed] = useState(false)
  const offset = (step: number) => (selected + step + vaultViews.length) % vaultViews.length

  function choose(index: number) {
    select(index)
    setZoomed(false)
    imageViewport.current?.scrollTo(0, 0)
  }
  function tabKeys(event: KeyboardEvent<HTMLDivElement>) {
    const directions: Record<string, number> = { ArrowLeft: offset(-1), ArrowRight: offset(1), Home: 0, End: vaultViews.length - 1 }
    const next = directions[event.key]
    if (next === undefined) return
    event.preventDefault()
    choose(next)
    event.currentTarget.querySelectorAll('button')[next]?.focus()
  }
  function inspect(button: HTMLButtonElement) {
    returnTo.current = button
    setInspecting(true)
    inspector.current?.showModal()
  }

  return <article className="exhibition-work print-exhibit" aria-labelledby={uid + '-title'}>
    <div className="exhibition-surface print-surface" data-view={view.id}>
      <div className="exhibition-title"><span>界面研究 · 示例数据</span><h3 id={uid + '-title'}>印次之间</h3></div>
      <div className="exhibition-switch" role="tablist" aria-label="印次之间的视图" onKeyDown={tabKeys}>
        {vaultViews.map((item, index) => <button key={item.id} type="button" role="tab"
          id={uid + item.id} aria-controls={uid + '-panel'} tabIndex={index === selected ? 0 : -1}
          aria-selected={index === selected} onClick={() => choose(index)}>{item.title}</button>)}
      </div>
      <div className="print-panel" role="tabpanel" id={uid + '-panel'} aria-labelledby={uid + view.id}>
        {view.id === 'printings' ? <div className="print-pair">
          <div className="print-edition"><span>标准边框</span><strong>2XM <b>#275</b></strong></div>
          <ExhibitComparison labels={['2XM #275 标准边框', '2XM #362 无边框']} value={split} onChange={setSplit}
            onCommit={value => replaceAnchor(printLink({ selected, split:value }))}>
            <img className="comparison-after" src="/media/mtg-362.webp" alt="2XM #362 无边框" draggable={false} />
            <img className="comparison-before" src="/media/mtg-275.webp" alt="2XM #275 标准边框" draggable={false} />
          </ExhibitComparison>
          <div className="print-edition"><span>无边框</span><strong>2XM <b>#362</b></strong></div>
        </div> : <button type="button" className="print-preview" aria-haspopup="dialog" aria-label={'查看完整' + view.title}
          onPointerDown={event => { swiped.current = false; press.current = event.pointerType === 'touch' ? { x:event.clientX, y:event.clientY } : null }}
          onPointerCancel={() => { press.current = null; swiped.current = true }}
          onPointerUp={event => {
            if (!press.current) return
            const dx = event.clientX - press.current.x, dy = event.clientY - press.current.y
            press.current = null
            swiped.current = Math.max(Math.abs(dx), Math.abs(dy)) > 12
            if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.5) choose(offset(dx < 0 ? 1 : -1))
          }}
          onClick={event => { if (!event.detail || !swiped.current) inspect(event.currentTarget) }}>
          <picture>
            <source media="(max-width: 640px)" srcSet={view.mobile} />
            <img src={view.src} alt={view.alt} width={view.width} height={view.height} decoding="async" />
          </picture>
        </button>}
      </div>
    </div>
    <div className="exhibition-caption">
      <p>{view.id === 'printings' ? '拖动卡面，对照 Mox Opal 的两种插画与边框。' : view.detail}</p>
      <div className="exhibition-links">
        <button type="button" ref={viewOriginal} aria-haspopup="dialog" onClick={event => inspect(event.currentTarget)}><Expand size={15} />查看全图</button>
        <a href="/projects/mtg-vault/#gallery">藏于光中 · 00:48</a>
        <a href="#mtg-vault">MTG Vault <ArrowUpRight size={14} /></a>
      </div>
    </div>
    <dialog className="vg-dialog" ref={inspector} aria-labelledby={uid + '-dialog'}
      onKeyDown={event => {
        if (!zoomed && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
          event.preventDefault()
          choose(offset(event.key === 'ArrowRight' ? 1 : -1))
        }
      }}
      onClose={() => {
        setInspecting(false)
        setZoomed(false)
        const target = returnTo.current?.isConnected ? returnTo.current : viewOriginal.current
        target?.focus({ preventScroll:true })
      }}
      onClick={event => {
        if (event.target !== inspector.current) return
        const rect = event.currentTarget.getBoundingClientRect()
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) inspector.current?.close()
      }}>
      <div className="vg-dialog-header"><h3 id={uid + '-dialog'}>印次之间 <span>/ {view.title}</span></h3>
        <button type="button" aria-label="关闭大图" onClick={() => inspector.current?.close()}><X size={20} /></button></div>
      <div className="vg-dialog-viewport" ref={imageViewport} data-zoomed={zoomed} tabIndex={zoomed ? 0 : -1}
        role="region" aria-label={zoomed ? '原尺寸图片，可滚动查看' : '作品大图'}>
        {inspecting && <img src={view.src} alt={view.alt} width={view.width} height={view.height} />}
      </div>
      <div className="vg-dialog-controls">
        <button type="button" aria-pressed={zoomed} onClick={() => setZoomed(!zoomed)}>
          {zoomed ? <Minus size={16} /> : <Plus size={16} />}{zoomed ? '适应窗口' : '原尺寸'}
        </button>
        <div className="vg-pagination"><button type="button" aria-label="上一视图" onClick={() => choose(offset(-1))}><ChevronLeft size={18}/></button>
          <span>{selected + 1} / {vaultViews.length}</span>
          <button type="button" aria-label="下一视图" onClick={() => choose(offset(1))}><ChevronRight size={18}/></button></div>
      </div>
    </dialog>
  </article>
}
