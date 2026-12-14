import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Link2, X } from 'lucide-react'

type Props = { fragment: () => string; label?: string; onShare?: () => void; caption?: string }

export default function ShareLink({ fragment, label = '复制当前作品链接', onShare, caption }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  const [copied, setCopied] = useState(false)
  const [manual, setManual] = useState('')
  const timer = useRef<number>(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copy() {
    onShare?.()
    const url = new URL('/', location.origin)
    url.hash = fragment()
    try {
      await navigator.clipboard.writeText(url.href)
      if (!dialog.current) return
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setManual(url.href)
    }
  }
  useEffect(() => {
    if (!manual) return
    dialog.current?.showModal()
    dialog.current?.querySelector('input')?.select()
  }, [manual])

  return <>
    <button type="button" className="showcase-share" title={label} aria-label={label} onClick={() => void copy()}>
      {copied ? <Check size={17}/> : <Link2 size={18}/>}
      {caption && <span>{caption}</span>}
      {copied && <span className="share-feedback" aria-hidden="true">已复制</span>}
    </button>
    <span className="sr-only" role="status">{copied ? '作品链接已复制' : ''}</span>
    {createPortal(<dialog className="showcase-share-dialog" ref={dialog} aria-labelledby={title}
      onClose={event => {
        // The portal can be opened inside the immersive artwork dialog.
        event.stopPropagation()
        setManual('')
      }}>
      <form method="dialog">
        <div>
          <h3 id={title}>手动复制作品链接</h3>
          <button type="submit" aria-label="关闭链接窗口"><X size={18} /></button>
        </div>
        <input aria-label="作品链接，选择后可复制" value={manual} readOnly onFocus={event => event.target.select()} />
      </form>
    </dialog>, document.body)}
  </>
}
