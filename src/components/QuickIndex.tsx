import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, Box, Braces, Command, CornerDownLeft, Download, Eclipse, Film, FolderOpen, Mail, Search, UserRound, X } from 'lucide-react'
import { projects } from '../data/portfolio'
import { galleryChapters, vaultFilms } from '../data/mtg'
import { galleryAnchors, getExhibits } from '../data/exhibits'
import { printLink } from '../lib/galleryLinks'
import { skillAnchor, skillAreas } from '../data/skills'
import './QuickIndex.css'

const hints: Record<string, string> = {
  flow: '流场 涡旋 粒子 生成艺术 Canvas',
  fold: 'Phase Form 3D 三维雕塑 光色对照',
  mtg: 'MTG Vault 卡牌 万智牌 卡面 印次 版本 对照 蛋白玛珂 Mox Opal',
}

type Entry = { title: string; area: string; anchor: string; fragment?: string; terms: string; aliases?: string[]; Icon: typeof Eclipse }

const entries: Entry[] = [
  ...projects.filter(item => !item.reserved).map(item => ({
    title: item.title, area: '项目', anchor: item.id, aliases: item.chineseTitle.split(' · '),
    terms: [...item.tags, item.caseStudy?.verification, item.caseStudy?.role, ...(item.id === 'mtg-vault'
      ? ['试算收据 补录买价 界面导览', ...[vaultFilms.brief, vaultFilms.story, vaultFilms.lesson].flatMap(film => [film.title, film.subtitle])] : [])].join(' '),
    Icon: FolderOpen,
  })),
  ...getExhibits('ion').map(({ id, label }) => ({
    title: label, area: '画廊', anchor: galleryAnchors[id], terms: hints[id] ?? '', Icon: Eclipse,
  })),
  { title: vaultFilms.gallery.title, area: '画廊短片', anchor: galleryAnchors.mtg, fragment: printLink({ selected:1, split:50 }),
    terms: ['卡展短片 卡册短片 视觉短片 卡册影片', vaultFilms.gallery.subtitle, ...galleryChapters.map(chapter => chapter.title)].join(' '),
    aliases: ['藏于光中', '藏余光中'], Icon: Film },
  { title: 'Iris Loop', area: '首页', anchor: 'iris-loop', terms: '3D 三维雕塑 光带', Icon: Box },
  { title: 'Phase Form', area: '首页', anchor: 'phase-form', terms: '3D 三维雕塑 折面光场', Icon: Box },
  ...skillAreas.map((area, index) => ({
    title: area.title, area: '能力', anchor: 'skills-' + index, terms: area.skills.map(s => s.name).join(' · '), Icon: Braces,
  })),
  { title: '关于杨梓睿', area: '简介', anchor: 'about', aliases: ['杨梓睿','Zane Yang'], terms: '成都理工大学 软件工程', Icon: UserRound },
  { title: '下载单页作品集', area: 'PDF', anchor: 'portfolio-pdf', aliases: ['简历','PDF','CV','Resume'], terms: '个人作品集 下载 Portfolio', Icon: Download },
  { title: '联系方式', area: '联系', anchor: 'contact', terms: 'Email 邮箱 GitHub 合作', Icon: Mail },
  ...skillAreas.flatMap(area => area.skills.map(skill => ({
    title: skill.name, area: '工具', anchor: skillAnchor(skill.name), terms: skill.note, Icon: Braces,
  }))),
]

const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[.\s·_-]+/g, '')
function rank(item: Entry, query: string) {
  const name = normalize(item.title)
  if (name === query) return 5
  if (name.startsWith(query)) return 4
  if (item.aliases?.some(alias => normalize(alias).includes(query))) return 3
  if (name.includes(query)) return 2
  // A tool already has a precise destination. Do not repeat its parent group.
  return normalize(item.area).includes(query) || (item.area !== '能力' && normalize(item.terms).includes(query)) ? 1 : 0
}

export default function QuickIndex({ onNavigate }: { onNavigate: (sectionId: string) => void }) {
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [selected, setSelected] = useState(0)
  const id = useId()
  const destination = useRef<HTMLElement | null>(null)
  const results = useMemo(() => {
    const term = normalize(value)
    if (!term) return entries.filter(item => item.area !== '工具' && !item.fragment)
    return entries.map(item => ({ item, score: rank(item, term) }))
      .filter(result => result.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(result => result.item)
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
    // Select the parent chapter in the same input event, before focus and scroll move.
    const section = node.closest<HTMLElement>('section[id]')
    onNavigate(section?.id ?? '')
    const details = node.closest('details')
    if (details) details.open = true
    const target = node instanceof HTMLDetailsElement ? node.querySelector('summary') : details ? node : section
    if (target && !target.hasAttribute('tabindex') && target.tagName !== 'SUMMARY') target.tabIndex = -1
    destination.current = target
    dialog.current?.close()
    // A real anchor click also selects an exhibit on a repeated fragment.
    const link = document.createElement('a')
    link.href = '#' + (entry.fragment ?? encodeURIComponent(entry.anchor))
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
          {results.map(({ title, area, anchor, fragment, Icon, terms }, index) =>
            <div key={fragment ?? anchor} id={id + '-' + index} role="option" aria-selected={index === selected}
              onPointerMove={e => { if (e.pointerType === 'mouse') setSelected(index) }}
              onMouseDown={e => e.preventDefault()} onClick={() => go(index)}>
              <Icon size={18} strokeWidth={1.6} />
              <div>{title}{(area === '能力' || area === '工具') && <small>{terms}</small>}</div>
              <span>{area}</span><ArrowUpRight size={15} />
            </div>)}
        </div>
        {!results.length && <p role="status">没有找到相关内容。试试「三维」或「Blender」。</p>}
        <footer><span><Command size={13} /> / Ctrl + K</span><span>↑ ↓ 选择</span><span><CornerDownLeft size={13} /> 前往</span></footer>
      </div>
    </dialog>
  </>
}
