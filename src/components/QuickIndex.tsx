import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, Box, Braces, Command, CornerDownLeft, Download, Eclipse, FolderOpen, Mail, Search, UserRound, X } from 'lucide-react'
import { projects } from '../data/portfolio'
import { galleryAnchors, getExhibits } from '../data/exhibits'
import { skillAreas } from '../data/skills'
import './QuickIndex.css'

const hints: Record<string, string> = {
  flow: '流场 涡旋 粒子 生成艺术 Canvas',
  fold: 'Phase Form 3D 三维雕塑 光色对照',
  mtg: 'MTG Vault 卡牌 万智牌 收藏 印次',
}

const entries = [
  ...getExhibits('ion').map(({ id, label }) => ({
    title: label, area: '画廊', anchor: galleryAnchors[id], terms: hints[id] ?? '', Icon: Eclipse,
  })),
  ...projects.filter(item => !item.reserved).map(item => ({
    title: item.title, area: '项目', anchor: item.id, terms: [item.chineseTitle, ...item.tags].join(' '), Icon: FolderOpen,
  })),
  { title: 'Iris Loop', area: '首页', anchor: 'iris-loop', terms: '3D 三维雕塑 光带', Icon: Box },
  { title: 'Phase Form', area: '首页', anchor: 'phase-form', terms: '3D 三维雕塑 折面光场', Icon: Box },
  ...skillAreas.map((area, index) => ({
    title: area.title, area: '能力', anchor: 'skills-' + index, terms: area.skills.map(s => s.name).join(' · '), Icon: Braces,
  })),
  { title: '关于杨梓睿', area: '简介', anchor: 'about', terms: 'Zane Yang 成都理工大学', Icon: UserRound },
  { title: '下载单页作品集', area: 'PDF', anchor: 'portfolio-pdf', terms: '简历 个人作品集 下载 Portfolio', Icon: Download },
  { title: '联系方式', area: '联系', anchor: 'contact', terms: 'Email 邮箱 GitHub 合作', Icon: Mail },
]
const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, '')

export default function QuickIndex() {
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [selected, setSelected] = useState(0)
  const id = useId()
  const destination = useRef<HTMLElement | null>(null)
  const results = useMemo(() => {
    const term = normalize(value)
    return entries.filter(item => normalize(item.title + item.area + item.terms).includes(term))
  }, [value])

  function open() {
    if (!dialog.current || document.querySelector('dialog[open]')) return
    setValue('')
    setSelected(0)
    destination.current = null
    dialog.current.showModal()
    search.current?.focus()
    dialog.current.querySelector('[role=listbox]')?.scrollTo(0, 0)
  }

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || document.querySelector('dialog[open]')) return
      const hotkey = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k'
      const slash = event.key === '/' && !event.ctrlKey && !event.metaKey && !(event.target as Element).closest('input,textarea,[contenteditable]')
      if (!hotkey && !slash) return
      event.preventDefault()
      open()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  function go(index: number) {
    const entry = results[index]
    if (!entry) return
    const node = document.getElementById(entry.anchor)
    if (!node) return
    if (node instanceof HTMLAnchorElement && node.hasAttribute('download')) {
      dialog.current?.close()
      node.click()
      return
    }
    if (node instanceof HTMLDetailsElement) node.open = true
    const section = node.closest('section')
    const target = node instanceof HTMLDetailsElement ? node.querySelector('summary') : section
    if (target && !target.hasAttribute('tabindex') && target.tagName !== 'SUMMARY') target.tabIndex = -1
    destination.current = target
    dialog.current?.close()
    // A real anchor click also selects an exhibit on a repeated fragment.
    const link = document.createElement('a')
    link.href = '#' + encodeURIComponent(entry.anchor)
    document.body.appendChild(link)
    link.click()
    link.remove()
  }
  return <>
    <button type="button" ref={trigger} className="index-trigger" title="站内搜索 · Ctrl / ⌘ K" aria-label="搜索作品与工具"
      aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k /" onClick={open}><Search size={19} strokeWidth={1.8} /></button>
    <dialog ref={dialog} className="quick-index" aria-label="作品与工具索引"
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}
      onClose={() => (destination.current ?? trigger.current)?.focus({ preventScroll: true })}>
      <div className="index-wrap">
        <div className="index-field">
          <Search size={20} />
          <input ref={search} type="text" role="combobox" autoComplete="off" spellCheck={false}
            aria-label="搜索作品与工具" aria-controls={id} aria-expanded="true" aria-autocomplete="list"
            aria-activedescendant={results.length ? id + '-' + selected : undefined}
            value={value} onChange={e => { setSelected(0); setValue(e.target.value); dialog.current?.querySelector('[role=listbox]')?.scrollTo(0,0) }}
            placeholder="搜索作品、技术或工具" onKeyDown={e => {
              if (e.nativeEvent.isComposing || !results.length) return
              if (e.key === 'Enter') { e.preventDefault(); go(selected); return }
              if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
              e.preventDefault()
              const next = (selected + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length
              setSelected(next)
              document.getElementById(id + '-' + next)?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
            }} />
          <button type="button" aria-label="关闭搜索" onClick={() => dialog.current?.close()}><X size={19} /></button>
        </div>
        <div id={id} role="listbox" aria-label="搜索结果">
          {results.map(({ title, area, anchor, Icon, terms }, index) =>
            <div key={anchor} id={id + '-' + index} role="option" aria-selected={index === selected}
              onPointerMove={e => { if (e.pointerType === 'mouse') setSelected(index) }}
              onMouseDown={e => e.preventDefault()} onClick={() => go(index)}>
              <Icon size={18} strokeWidth={1.6} />
              <div>{title}{area === '能力' && <small>{terms}</small>}</div>
              <span>{area}</span><ArrowUpRight size={15} />
            </div>)}
        </div>
        {!results.length && <p role="status">没有找到相关内容。试试「三维」或「Blender」。</p>}
        <footer><span><Command size={13} /> / Ctrl + K</span><span>↑ ↓ 选择</span><span><CornerDownLeft size={13} /> 前往</span></footer>
      </div>
    </dialog>
  </>
}
