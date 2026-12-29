import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, BookOpen, Github, MonitorSmartphone, Palette, Play, X } from 'lucide-react'
import ShowcaseCarousel from '../components/ShowcaseCarousel'
import ProjectVisual from '../components/ProjectVisual'
import VaultCaseLink from '../components/VaultCaseLink'
import { parallaxViews } from '../data/exhibits'
import { mtg, vaultFilms } from '../data/mtg'
import { portfolioSource, projects, type Project } from '../data/portfolio'
import { usePalette } from '../hooks/usePalette'
import { useShowcaseAnchor } from '../hooks/useShowcaseAnchor'
import { currentAnchorId, replaceAnchor } from '../lib/anchor'
import VaultViewer, { type VaultMode } from './VaultViewer'
import CharacterPreview from './CharacterPreview'
import './projects.css'

const isReserved = (project: Project) => project.reserved === true && project.status === '规划中'
const items = projects.map(project => ({ id: project.id, label: project.title, autoplay: !isReserved(project) }))
const anchors = Object.fromEntries(items.map(({ id }) => [id, id]))
const projectAliases = { projects: mtg.id } // Explicit visits open the first case for reading. Scrolling past still rotates.

function VaultPreview({ open }: { open: (mode: VaultMode) => void }) {
  return (
    <div className="case-media case-vault">
      <VaultCaseLink from={mtg.id} demo />
      <button className="case-gallery-link case-side-action" type="button" aria-haspopup="dialog" onClick={() => open('guide')}>
        <BookOpen size={17} aria-hidden="true" />界面导览
      </button>
      <button className="case-film-trigger" type="button" onClick={() => open('film')} aria-haspopup="dialog"
        title={vaultFilms.brief.subtitle}>
        <ProjectVisual scene="vault"><span className="case-overview-preview">
          <img src="/projects/mtg-vault/media/overview.webp" width="1440" height="900" loading="lazy" decoding="async"
            alt="" />
        </span><span className="case-sample">界面示意</span></ProjectVisual>
        <span className="case-film-bar">
          <Play size={15} fill="currentColor" aria-hidden="true" />
          <span><span className="sr-only">播放</span><span className="case-verb">账本</span>速览</span>
          <span className="case-film-time">{vaultFilms.brief.duration}</span>
        </span>
      </button>
    </div>
  )
}

const DeviceStudy = lazy(() => import('./DeviceStudy').catch(() => ({
  default: () => <p role="alert">暂时无法载入对照。请检查网络后刷新页面。</p>,
})))

function SiteStudy({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [photos, setPhotos] = useState(false)
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog className="device-study" ref={dialog} aria-labelledby="study-title"
    onClose={event => { if (event.target === event.currentTarget) onClose() }}
    onClick={event => { if (event.currentTarget === event.target) dialog.current?.close() }}>
    <header>
      <h3 id="study-title"><span>ZY Parallax</span> 三端设计对照</h3>
      <div role="group" aria-label="对照方式" className="study-mode">
        <button type="button" aria-pressed={!photos} onClick={() => setPhotos(false)}>布局示意</button>
        <button type="button" aria-pressed={photos} onClick={() => setPhotos(true)}>页面实图</button>
      </div>
      <button type="button" aria-label="关闭三端设计对照" onClick={() => dialog.current?.close()}><X size={19} /></button>
    </header>
    <Suspense fallback={<p role="status">正在载入对照…</p>}><DeviceStudy photos={photos} /></Suspense>
  </dialog>
}

type Viewer = VaultMode | 'design'

function linkedViewer(): Viewer | null {
  const id = currentAnchorId()
  const params = new URLSearchParams(location.hash.split('?')[1])
  if (id === 'zy-parallax' && params.get('design') === '1') return 'design'
  if (id === mtg.id) {
    if (params.get('open') === 'guide') return 'guide'
    if (params.get('open') === 'brief') return 'film'
  }
  return null
}

function SitePreview({ open }: { open: () => void }) {
  const { palette } = usePalette()
  const screens = parallaxViews[palette]
  return (
    <div className="case-media case-site">
      <button type="button" className="case-film-trigger case-site-link" aria-label="三端设计对照"
        aria-haspopup="dialog" onClick={open}>
        <ProjectVisual scene="site">
          <span className="case-laptop">
            <img src={screens.desktop} width="1147" height="645" loading="lazy" decoding="async" alt="电脑端首页" />
          </span>
          <span className="case-tablet">
            <img src={screens.tablet} width="576" height="768" loading="lazy" decoding="async" alt="平板端交互画廊" />
          </span>
          <span className="case-phone">
            <img src={screens.phone} width="293" height="597" loading="lazy" decoding="async" alt="手机端精选项目" />
          </span>
        </ProjectVisual>
        <span className="case-film-bar"><MonitorSmartphone size={17} aria-hidden="true" />三端设计对照</span>
      </button>
      <a className="case-side-action case-open-gallery" href="#gallery-flow?lab=process" aria-haspopup="dialog"
        aria-label="看生成过程，约 15 秒，打开 Vector Bloom 创作时间轴">
        <Play size={15} fill="currentColor" aria-hidden="true" />
        <span>看生成过程<span className="case-duration">15 秒</span></span>
      </a>
      <a className="case-side-action case-open-source" href={portfolioSource} target="_blank" rel="noopener noreferrer"
        aria-label="查看项目源码（在新标签页打开 GitHub）">
        <Github size={16} aria-hidden="true" /><span><span className="case-verb">查看</span>项目源码</span><ArrowUpRight size={14} aria-hidden="true" />
      </a>
    </div>
  )
}

function ProjectImage({ preview }: { preview: NonNullable<Project['preview']> }) {
  const picture = <span className="case-overview-preview">
    <img src={preview.src} alt={preview.alt} width={preview.width} height={preview.height} loading="lazy" decoding="async" />
  </span>
  if (!preview.link) return <figure className="case-image-evidence">{picture}</figure>
  const external = /^https?:\/\//i.test(preview.link.href)
  const cover = (
    <a className="case-film-trigger" href={preview.link.href}
      aria-label={external ? preview.link.label + '（在新标签页打开）' : undefined} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}>
      <ProjectVisual>{picture}</ProjectVisual>
      <span className="case-film-bar">{preview.link.label}<ArrowUpRight size={16} aria-hidden="true" /></span>
    </a>
  )
  if (!preview.actions) return cover
  const { gallery, source } = preview.actions
  return (
    <div className="case-media case-site">
      {cover}
      <a className="case-side-action case-open-gallery" href={gallery.href}>
        <Palette size={16} aria-hidden="true" />{gallery.label}
      </a>
      <a className="case-side-action case-open-source" href={source.href} target="_blank" rel="noopener noreferrer"
        aria-label={source.label + '（在新标签页打开 GitHub）'}>
        <Github size={16} aria-hidden="true" />{source.label}<ArrowUpRight size={14} aria-hidden="true" />
      </a>
    </div>
  )
}

export default function Projects() {
  const section = useRef<HTMLElement>(null)
  const [viewer, setViewer] = useState(linkedViewer)
  const [activeId, select, deepLinkVersion] = useShowcaseAnchor('projects', anchors, mtg.id, projectAliases)
  useEffect(() => {
    function follow() {
      setViewer(linkedViewer())
    }
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [])
  const current = projects.find(project => project.id === activeId) ?? projects[0]
  const isVault = current.id === mtg.id
  const isParallax = current.id === 'zy-parallax'
  const category = isVault ? '个人软件项目' : isParallax ? '独立设计与开发' : current.preview && current.chineseTitle
  const related = current.links
  const reserved = isReserved(current)
  const hasMedia = isVault || isParallax || Boolean(current.preview)
  const titleId = isVault ? 'mtg-title' : `${current.id}-title`

  function closeViewer() {
    const fromLink = linkedViewer() === viewer
    if (fromLink) replaceAnchor(current.id)
    setViewer(null)
    const selector = viewer === 'guide' ? '.case-gallery-link' : '.case-film-trigger'
    const target = section.current?.querySelector<HTMLButtonElement>(`.showcase-slide ${selector}`)
    if (!target) return
    target.focus({ preventScroll: true })
    if (fromLink) {
      const action = target.getBoundingClientRect()
      const top = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0
      if (action.bottom <= top || action.bottom > window.innerHeight) target.scrollIntoView({ block: 'end', behavior: 'instant' })
    }
  }

  return (
    <section ref={section} id="projects" className="case-index chapter" aria-labelledby="projects-heading">
      {items.map(({ id }) => <span key={id} id={id} className="case-anchor" aria-hidden="true" />)}
      <ShowcaseCarousel items={items} activeId={activeId} onChange={select} deepLinkVersion={deepLinkVersion}
        getShareHash={id => anchors[id]} ariaLabel="项目轮播" className="case-carousel"
        heading={<header className="section-header case-heading"><h2 id="projects-heading">Selected Projects</h2><p>精选项目</p></header>}>
        <article className="case-feature" aria-labelledby={titleId} data-project={current.id} data-reserved={reserved || undefined}
          data-text-only={!hasMedia || undefined}>
          {current.preview?.exhibit && current.preview.link ? (
            <CharacterPreview project={current} titleId={titleId} embed={current.preview.exhibit}
              poster={current.preview.src} alt={current.preview.alt} link={current.preview.link} />
          ) : <div className="case-feature-copy">
            <p className="case-edition">
              {category && <>{category} <span aria-hidden="true">/</span></>}
              {current.status}
            </p>
            <h3 id={titleId}>{current.title}</h3>
            {(current.caseStudy || current.chineseTitle) && <p className="case-name">{current.caseStudy?.summary ?? current.chineseTitle}</p>}
            {!current.caseStudy && current.description && <p className="case-description">{current.description}</p>}
            {current.tags.length > 0 && <ul className="case-tags" aria-label="技术栈">
              {current.tags.map(tag => <li key={tag}>{tag}</li>)}
            </ul>}
          </div>}
          {isVault ? <VaultPreview open={setViewer} /> : isParallax ? (
            <SitePreview open={() => setViewer('design')} />
          ) : current.preview && !current.preview.exhibit ? <ProjectImage preview={current.preview} /> : null}
          {!reserved && (current.caseStudy || related.length > 0) && (
            <div className="case-details">
              {current.caseStudy && <dl className="case-facts">
                {current.caseStudy.role && <div><dt>职责</dt><dd>{current.caseStudy.role}</dd></div>}
                <div><dt>难点</dt><dd>{current.caseStudy.problem}</dd></div>
                <div><dt>实现</dt><dd>{current.caseStudy.outcome}</dd></div>
                {current.caseStudy.verification && <div><dt>验证</dt><dd>{current.caseStudy.verification}</dd></div>}
              </dl>}
              {related.length > 0 && <div className="case-links">
                {isVault ? <VaultCaseLink from={mtg.id} /> : related.map(link => (
                  <a key={link.href} className="case-inline-link" href={link.href}
                    target={link.href.startsWith('https://') ? '_blank' : undefined}
                    rel={link.href.startsWith('https://') ? 'noreferrer' : undefined}>
                    {link.label}<ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                ))}
                {isVault && <span className="case-assistance">开发、测试与影像制作使用 AI 辅助</span>}
              </div>}
            </div>
          )}
        </article>
      </ShowcaseCarousel>

      {viewer === 'design' ? <SiteStudy onClose={closeViewer} />
        : viewer && <VaultViewer key={viewer} initial={viewer} onClose={closeViewer} />}
    </section>
  )
}
