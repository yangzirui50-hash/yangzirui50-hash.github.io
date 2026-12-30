import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, Box, Braces, Command, CornerDownLeft, Download, Eclipse, Film, FolderOpen, Mail, ReceiptText, Search, SlidersHorizontal, UserRound, X } from 'lucide-react'
import { portfolioSource, projects } from '../data/portfolio'
import { galleryChapters, mtg, vaultFilms } from '../data/mtg'
import { galleryAnchors, getExhibits, sculptureTitles, vaultViews } from '../data/exhibits'
import { printLink } from '../lib/galleryLinks'
import type { LabMode } from '../lib/labSession'
import { rememberVaultReturn } from '../lib/vaultReturn'
import { skillAnchor, skillAreas } from '../data/skills'
import './QuickIndex.css'

const hints: Record<string, string> = {
  flow: '交互艺术 实时光场 流场 涡旋 粒子 生成艺术 Canvas',
  qiaocheng: 'Qiao Cheng 失重电台 岚津 吉他手 Unity 6 游戏角色 角色设计 面部建模 三维肖像 3D 实时渲染 WebGL 白模 布光',
  fold: 'Phase Form 3D 三维雕塑 光色对照',
  palette: 'Palette Lab 配色实验 光场取色 色板 色卡 色值 色彩占比 HEX',
  mtg: 'MTG Vault 卡牌 万智牌 卡面 印次 版本 对照 蛋白玛珂 Mox Opal',
}

type Entry = {
  title: string; area: string; terms: string; aliases?: string[]; Icon: typeof Eclipse
  anchor: string; fragment?: string; vaultChapter?: boolean; external?: string
}

function chapter(anchor: string, title: string, terms: string, aliases: string[] = []): Entry {
  return { title, area: mtg.title, anchor, vaultChapter: true, terms, aliases, Icon: anchor === 'demo' || anchor === 'batches' ? ReceiptText : Braces }
}

function experiment(mode: LabMode, title: string, terms: string): Entry {
  return { title, area: '创作实验', anchor: galleryAnchors.flow, fragment: galleryAnchors.flow + '?lab=' + mode, terms, Icon: SlidersHorizontal }
}

function sculpture(title: string, anchor: string, terms: string): Entry[] {
  return [
    { title, area: '首页', anchor, terms, Icon: Box },
    { title: '进入 3D · ' + title, area: '三维展台', anchor, fragment: anchor + '?open=3d',
      aliases: [title + ' 3D', '加载 3D', '进入三维展台'], terms: '三维雕塑', Icon: Box },
  ]
}

const entries: Entry[] = [
  ...projects.filter(item => !item.reserved).map(item => ({
    title: item.title, area: '项目', anchor: item.id, aliases: item.chineseTitle.split(' · '),
    terms: [...item.tags, item.description, item.caseStudy?.summary, item.caseStudy?.verification, item.caseStudy?.role, ...(item.id === mtg.id
      ? [vaultFilms.story, vaultFilms.lesson].flatMap(film => [film.title, film.subtitle])
      : item.id === 'zy-parallax' ? ['交互画廊'] : [])].join(' '),
    Icon: FolderOpen,
  })),
  { title: '三端设计对照', area: 'ZY Parallax', anchor: 'zy-parallax', fragment: 'zy-parallax?design=1',
    aliases: ['三端对照', '响应式布局', '手机适配', '跨屏'], terms: '桌面 平板 手机 三端设计对照', Icon: SlidersHorizontal },
  { title: '查看项目源码', area: 'GitHub · 新标签页', anchor: 'zy-parallax', external: portfolioSource,
    terms: '查看源码 网站源码 项目源代码 ZY Parallax 源码 GitHub 仓库', Icon: Braces },
  { title: '界面导览', area: mtg.title, anchor: mtg.id, fragment: mtg.id + '?open=guide',
    terms: '查看界面导览 产品导览', Icon: FolderOpen },
  { title: vaultFilms.brief.title, area: mtg.title, anchor: mtg.id, fragment: mtg.id + '?open=brief',
    terms: '播放账本速览 ' + vaultFilms.brief.subtitle, Icon: Film },
  ...getExhibits('ion').map(({ id, label }) => ({
    title: label, area: '画廊', anchor: galleryAnchors[id], terms: hints[id] ?? '', Icon: Eclipse,
  })),
  experiment('process', '创作过程时间轴', 'Vector Bloom 光场实验 创作实验模式 创作时间轴 创作流程 实验室 看生成过程 15 秒 还原实验 定格时刻'),
  experiment('depth', '空间层次', '光场层次 等亮线束 分层光场'),
  experiment('mesh', '曲面骨架', '拆解光场 经纬网格 线束结构'),
  experiment('tracks', '粒子轨迹', '微光 光带 粒子尾迹 粒子追踪 选取粒子 轨迹时刻'),
  experiment('tone', '冷暖光谱', '色彩对照 离子紫 日冕橙'),
  { title: '流场参数', area: 'Vector Bloom', anchor: galleryAnchors.flow, fragment: galleryAnchors.flow + '?open=params',
    terms: '涡旋强度 调整参数 调节流场', Icon: SlidersHorizontal },
  { title: '沉浸观看', area: 'Vector Bloom', anchor: galleryAnchors.flow, fragment: galleryAnchors.flow + '?open=immersive',
    terms: '沉浸模式 全屏观看', Icon: Eclipse },
  { title: vaultViews[0].title, area: '画廊', anchor: galleryAnchors.mtg, fragment: printLink({ selected:0, split:50 }),
    terms: '对比卡面 标准边框 无边框', Icon: SlidersHorizontal },
  { title: vaultFilms.gallery.title, area: '画廊短片', anchor: galleryAnchors.mtg, fragment: printLink({ selected:1, split:50 }),
    terms: ['卡展短片 卡册短片 视觉短片 卡册影片', vaultFilms.gallery.subtitle, ...galleryChapters.map(chapter => chapter.title)].join(' '),
    aliases: ['藏于光中', '藏余光中'], Icon: Film },
  chapter('', mtg.links[0].label, 'MTG Vault 案例 项目详情'),
  chapter('demo', '试算收据', '试算买入成本 估值 阳光戒', ['补录买价', '买入成本', '历史盈亏', '补录收据', '补录 ¥800 收据', '收据试算']),
  chapter('batches', '多批次试算', '同一张牌 分两次买', ['分批核算', '批次验证', '多笔买入', '试试分批核算']),
  chapter('engineering', '工程验证', '工程记录 测试记录 数据核对 回归测试 账本验证 工程证据'),
  chapter('retry', '重复同步', '同日同步 去重 每日更新 幂等'),
  chapter('conflict', '写入冲突', '旧页面 版本过期 409 冲突处理 并发写入'),
  chapter('recovery', '备份恢复', '备份还原 恢复备份 数据恢复 SQLite 事务回滚'),
  chapter('printings', '版本对照', '卡牌版本 印次对照 按版本查价 闪电击 反击咒语'),
  chapter('series', '系列筛选', '账本体验 虚空边域 子系列 收藏清单'),
  ...sculpture(sculptureTitles.iris, 'iris-loop', '3D 三维雕塑 光带'),
  ...sculpture(sculptureTitles.phase, 'phase-form', '3D 三维雕塑 折面光场'),
  ...skillAreas.map((area, index) => ({
    title: area.title, area: '能力', anchor: 'skills-' + index, aliases: ['技术栈', '能力与工具'], terms: area.skills.map(s => s.name).join(' · '), Icon: Braces,
  })),
  { title: '关于杨梓睿', area: '简介', anchor: 'about', aliases: ['杨梓睿','Zane Yang'], terms: '成都理工大学 软件工程', Icon: UserRound },
  { title: '下载单页作品集', area: 'PDF', anchor: 'portfolio-pdf', aliases: ['简历', '单页 PDF', 'CV', 'Resume'],
    terms: '个人作品集 下载 Portfolio 下载 PDF 下载简历 下载单页 PDF 作品集 下载单页作品集 PDF 下载作品集 PDF', Icon: Download },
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
  // Keep a broad search like 项目 on the site, ahead of 查看项目源码.
  if (normalize(item.area) === query || item.aliases?.some(alias => normalize(alias).includes(query))) return 3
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
    if (!term) return entries.filter(item => item.area !== '工具' && !item.fragment && !item.vaultChapter && !item.external)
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
    if (entry.external) {
      dialog.current?.close()
      window.open(entry.external, '_blank', 'noopener,noreferrer')
      return
    }
    if (entry.vaultChapter) {
      dialog.current?.close()
      // Reset any prior gallery return address. Browser Back still restores
      // where the visitor searched, while the case's own link opens the project.
      rememberVaultReturn(mtg.id)
      location.assign(mtg.links[0].href + (entry.anchor ? '#' + entry.anchor : ''))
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
            placeholder="搜索作品、操作或技术" onKeyDown={e => {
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
          {results.map(({ title, area, anchor, fragment, external, Icon, terms }, index) =>
            <div key={fragment ?? external ?? anchor} id={id + '-' + index} role="option" aria-selected={index === selected}
              onPointerMove={e => { if (e.pointerType === 'mouse') setSelected(index) }}
              onMouseDown={e => e.preventDefault()} onClick={() => go(index)}>
              <Icon size={18} strokeWidth={1.6} />
              <div>{title}{(area === '能力' || area === '工具') && <small>{terms}</small>}</div>
              <span>{area}</span><ArrowUpRight size={15} />
            </div>)}
        </div>
        {!results.length && <p role="status">没有找到相关内容。试试「时间轴」「进入 3D」或「Blender」。</p>}
        <footer><span><Command size={13} /> / Ctrl + K</span><span>↑ ↓ 选择</span><span><CornerDownLeft size={13} />
          {results[selected]?.external ? '打开外链' : results[selected]?.anchor === 'portfolio-pdf' ? '下载 PDF' : '前往'}
        </span></footer>
      </div>
    </dialog>
  </>
}
