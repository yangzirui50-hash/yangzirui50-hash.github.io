import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, Box, Braces, Command, CornerDownLeft, Download, Eclipse, Film, FolderOpen, Mail, ReceiptText, Search, SlidersHorizontal, UserRound, X } from 'lucide-react'
import { projects } from '../data/portfolio'
import { galleryChapters, mtg, vaultFilms } from '../data/mtg'
import { galleryAnchors, getExhibits } from '../data/exhibits'
import { printLink } from '../lib/galleryLinks'
import { rememberVaultReturn } from '../lib/vaultReturn'
import { skillAnchor, skillAreas } from '../data/skills'
import './QuickIndex.css'

const hints: Record<string, string> = {
  flow: '交互艺术 实时光场 流场 涡旋 粒子 生成艺术 Canvas',
  fold: 'Phase Form 3D 三维雕塑 光色对照',
  mtg: 'MTG Vault 卡牌 万智牌 卡面 印次 版本 对照 蛋白玛珂 Mox Opal',
}

type Entry = { title: string; area: string; anchor: string; fragment?: string; terms: string; aliases?: string[]; Icon: typeof Eclipse; vaultChapter?: boolean }

function chapter(anchor: string, title: string, terms: string, aliases: string[] = []): Entry {
  return { title, area: mtg.title, anchor, vaultChapter: true, terms, aliases, Icon: anchor === 'demo' ? ReceiptText : Braces }
}

function experiment(mode: string, title: string, terms: string): Entry {
  return { title, area: '创作实验', anchor: galleryAnchors.flow, fragment: galleryAnchors.flow + '?lab=' + mode, terms, Icon: SlidersHorizontal }
}

const entries: Entry[] = [
  ...projects.filter(item => !item.reserved).map(item => ({
    title: item.title, area: '项目', anchor: item.id, aliases: item.chineseTitle.split(' · '),
    terms: [...item.tags, item.caseStudy?.summary, item.caseStudy?.verification, item.caseStudy?.role, ...(item.id === mtg.id
      ? ['界面导览', ...[vaultFilms.brief, vaultFilms.story, vaultFilms.lesson].flatMap(film => [film.title, film.subtitle])]
      : item.id === 'zy-parallax' ? ['三端设计 三端对照 响应式布局 手机适配 跨屏 交互画廊'] : [])].join(' '),
    Icon: FolderOpen,
  })),
  ...getExhibits('ion').map(({ id, label }) => ({
    title: label, area: '画廊', anchor: galleryAnchors[id], terms: hints[id] ?? '', Icon: Eclipse,
  })),
  experiment('depth', '空间层次', 'Vector Bloom 光场实验 创作实验模式 光场层次 实验室'),
  experiment('mesh', '曲面骨架', '经纬网格 线束结构'),
  experiment('tracks', '粒子轨迹', '微光 光带 粒子尾迹'),
  experiment('tone', '冷暖光谱', '色彩对照 离子紫 日冕橙'),
  { title: vaultFilms.gallery.title, area: '画廊短片', anchor: galleryAnchors.mtg, fragment: printLink({ selected:1, split:50 }),
    terms: ['卡展短片 卡册短片 视觉短片 卡册影片', vaultFilms.gallery.subtitle, ...galleryChapters.map(chapter => chapter.title)].join(' '),
    aliases: ['藏于光中', '藏余光中'], Icon: Film },
  chapter('demo', '试算收据', '收据试算 试算买入成本 补录收据 估值 阳光戒', ['补录买价', '买入成本', '历史盈亏', '补录收据']),
  chapter('engineering', '工程验证', '工程记录 测试记录 数据核对 回归测试 账本验证 工程证据'),
  chapter('retry', '重复同步', '同日同步 去重 每日更新 幂等'),
  chapter('conflict', '写入冲突', '旧页面 版本过期 409 冲突处理 并发写入'),
  chapter('recovery', '备份恢复', '备份还原 恢复备份 数据恢复 SQLite 事务回滚'),
  chapter('printings', '版本对照', '卡牌版本 印次对照 按版本查价 闪电击 反击咒语'),
  chapter('series', '系列筛选', '账本体验 虚空边域 子系列 收藏清单'),
  { title: 'Iris Loop', area: '首页', anchor: 'iris-loop', terms: '3D 三维雕塑 光带', Icon: Box },
  { title: 'Phase Form', area: '首页', anchor: 'phase-form', terms: '3D 三维雕塑 折面光场', Icon: Box },
  ...skillAreas.map((area, index) => ({
    title: area.title, area: '能力', anchor: 'skills-' + index, aliases: ['技术栈', '能力与工具'], terms: area.skills.map(s => s.name).join(' · '), Icon: Braces,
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
    if (!term) return entries.filter(item => item.area !== '工具' && !item.fragment && !item.vaultChapter)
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
    if (entry.vaultChapter) {
      dialog.current?.close()
      // Reset any prior gallery return address. Browser Back still restores
      // where the visitor searched, while the case's own link opens the project.
      rememberVaultReturn(mtg.id)
      location.assign(mtg.links[0].href + '#' + entry.anchor)
      return
    }
    const node = document.getElementById(entry.anchor)
    if (!node) return
    if (node instanceof HTMLAnchorElement && node.hasAttribute('download')) {
      dialog.current?.close()
      node.click()
      return
    }
    const section = node.closest<HTMLElement>('section[id]')
    const details = node.closest('details')
    if (details) details.open = true
    const target = node instanceof HTMLDetailsElement ? node.querySelector('summary') : details ? node : section
    if (target && !target.hasAttribute('tabindex') && target.tagName !== 'SUMMARY') target.tabIndex = -1
    destination.current = target
    dialog.current?.close()
    // Native close can first restore focus to the previous chapter. Select
    // the destination afterwards, still before the next paint.
    onNavigate(section?.id ?? '')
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
            placeholder="搜索作品、演示或技术" onKeyDown={e => {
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
