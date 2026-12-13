import { useRef, useState } from 'react'
import { ArrowUpRight, BookOpen, Play, X } from 'lucide-react'
import ShowcaseCarousel from '../components/ShowcaseCarousel'
import ProjectVisual from '../components/ProjectVisual'
import { parallaxViews } from '../data/exhibits'
import { mtg } from '../data/mtg'
import { projects } from '../data/portfolio'
import type { Project } from '../data/portfolio'
import { usePalette } from '../hooks/usePalette'
import { useShowcaseAnchor } from '../hooks/useShowcaseAnchor'
import VaultGuide from './VaultGuide'
import './projects.css'

const isReserved = (project: Project) => project.reserved === true && project.status === '规划中'
const items = projects.map(project => ({ id: project.id, label: project.title, autoplay: !isReserved(project) }))
const anchors = Object.fromEntries(items.map(({ id }) => [id, id]))

function VaultPreview({ openFilm }: { openFilm: () => void }) {
  return (
    <button className="case-film-trigger" type="button" onClick={openFilm}
      aria-label="观看项目演示 02:54 · MTG Vault" aria-haspopup="dialog">
      <ProjectVisual><span className="case-overview-preview">
        <img src="/media/mtg-overview.webp" width="1585" height="892" loading="lazy" decoding="async"
          alt="MTG Vault 收藏概览，展示卡牌数量、参考估值及走势。" />
      </span></ProjectVisual>
      <span className="case-film-bar">
        <span className="case-play-icon"><Play size={15} fill="currentColor" strokeWidth={0} aria-hidden="true" /></span>
        <span>观看项目演示</span>
        <span className="case-film-time">02:54</span>
        <ArrowUpRight size={17} aria-hidden="true" />
      </span>
    </button>
  )
}

function ProjectImage({ preview }: { preview: NonNullable<Project['preview']> }) {
  const picture = <span className="case-overview-preview">
    <img src={preview.src} alt={preview.alt} width={preview.width} height={preview.height} loading="lazy" decoding="async" />
  </span>
  if (!preview.link) return <figure className="case-image-evidence">{picture}</figure>
  const external = /^https?:\/\//i.test(preview.link.href)
  return (
    <a className="case-film-trigger" href={preview.link.href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}>
      <ProjectVisual>{picture}</ProjectVisual>
      <span className="case-film-bar">{preview.link.label}<ArrowUpRight size={16} aria-hidden="true" /></span>
    </a>
  )
}

export default function Projects() {
  const { palette } = usePalette()
  const sitePreview = parallaxViews[palette]
  const player = useRef<HTMLDialogElement>(null)
  const guide = useRef<HTMLDialogElement>(null)
  const [filmOpen, setFilmOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [activeId, select, deepLinkVersion] = useShowcaseAnchor('projects', anchors, mtg.id)
  const current = projects.find(project => project.id === activeId) ?? projects[0]
  const isVault = current.id === mtg.id
  const isParallax = current.id === 'zy-parallax'
  const reserved = isReserved(current)
  const hasMedia = isVault || isParallax || reserved || Boolean(current.preview)
  const titleId = isVault ? 'mtg-title' : `${current.id}-title`

  function openFilm() {
    player.current?.showModal()
    setFilmOpen(true)
  }

  return (
    <section id="projects" className="case-index chapter" aria-labelledby="projects-heading">
      {items.map(({ id }) => <span key={id} id={id} className="case-anchor" aria-hidden="true" />)}
      <ShowcaseCarousel items={items} activeId={activeId} onChange={select} deepLinkVersion={deepLinkVersion}
        getShareHash={id => anchors[id]} ariaLabel="项目轮播" className="case-carousel"
        heading={<header className="section-header case-heading"><h2 id="projects-heading">Selected Projects</h2><p>精选项目</p></header>}>
        <article className="case-feature" aria-labelledby={titleId} data-project={current.id} data-reserved={reserved || undefined}
          data-text-only={!hasMedia || undefined}>
          <div className="case-feature-copy">
            <p className="case-edition">
              {isVault || isParallax ? <>独立开发 <span aria-hidden="true">/</span> {isVault ? `演示版 ${mtg.edition}` : current.status}</> : current.status}
            </p>
            <h3 id={titleId}>{current.title}</h3>
            {current.chineseTitle && <p className="case-name">{current.chineseTitle}</p>}
            {!isVault && !isParallax && current.description && <p className="case-description">{current.description}</p>}
          </div>
          {isVault ? <VaultPreview openFilm={openFilm} /> : reserved ? (
            <div className="case-reserved-preview" aria-hidden="true" />
          ) : isParallax ? (
            <a href="#gallery-flow" className="case-film-trigger case-site-link">
              <ProjectVisual><span className="case-site-preview">
                <img src={sitePreview.src} width={sitePreview.width} height={sitePreview.height}
                  alt={sitePreview.alt} loading="lazy" decoding="async" />
              </span></ProjectVisual>
              <span className="case-film-bar">
                <span className="case-play-icon"><ArrowUpRight size={17} aria-hidden="true" /></span>
                <span>体验 Vector Bloom</span><span className="case-film-time">实时交互</span>
              </span>
            </a>
          ) : current.preview ? <ProjectImage preview={current.preview} /> : null}
          {!reserved && (current.caseStudy || current.tags.length > 0 || current.links.length > 0) && (
            <div className="case-details">
              {current.caseStudy && <dl className="case-facts">
                <div><dt>用户</dt><dd>{current.caseStudy.audience}</dd></div>
                <div><dt>难点</dt><dd>{current.caseStudy.problem}</dd></div>
                <div><dt>实现</dt><dd>{current.caseStudy.outcome}</dd></div>
              </dl>}
              {current.tags.length > 0 && <ul className="case-tags" aria-label="技术栈">
                {current.tags.map(tag => <li key={tag}>{tag}</li>)}
              </ul>}
              {(isVault || isParallax || current.links.length > 0) && <div className="case-links">
                {isVault ? <button className="case-gallery-link" type="button" aria-haspopup="dialog" onClick={() => {
                  guide.current?.showModal()
                  setGuideOpen(true)
                }}><BookOpen size={15} aria-hidden="true" />使用说明与界面</button> : isParallax ? (
                  <a className="case-gallery-link" href="#gallery-fold">探索折面光场<ArrowUpRight size={15} aria-hidden="true" /></a>
                ) : null}
                {current.links.map(link => (
                  <a key={link.href} className="case-inline-link" href={link.href}
                    target={link.href.startsWith('https://') ? '_blank' : undefined}
                    rel={link.href.startsWith('https://') ? 'noreferrer' : undefined}>
                    {isVault ? '对照卡牌印次' : link.label}<ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                ))}
              </div>}
            </div>
          )}
        </article>
      </ShowcaseCarousel>

      <dialog className="case-film" ref={player} aria-labelledby="case-film-title" onClose={() => setFilmOpen(false)}
        onClick={event => { if (event.target === event.currentTarget) player.current?.close() }}>
        <div className="case-film-inner">
          <header><h3 id="case-film-title">{mtg.title} <span>/ 项目演示</span></h3><button type="button" aria-label="关闭项目演示" onClick={() => player.current?.close()}><X size={21} aria-hidden="true" /></button></header>
          {filmOpen && <video src={mtg.demo} controls playsInline preload="none" poster="/media/mtg-overview.webp" aria-label="MTG Vault 操作演示，普通话旁白，内嵌中文字幕" />}
          <footer><span>合成账本演示 · 普通话 / 中文字幕</span><span>卡图 © Wizards of the Coast LLC · Wizards / Scryfall</span></footer>
        </div>
      </dialog>
      <dialog className="case-film case-guide" ref={guide} aria-labelledby="case-guide-title" onClose={() => setGuideOpen(false)}
        onClick={event => { if (event.target === event.currentTarget) guide.current?.close() }}>
        <div className="case-film-inner">
          <header>
            <h3 id="case-guide-title">MTG Vault <span>/ 使用说明与界面</span></h3>
            <button type="button" aria-label="关闭使用说明" onClick={() => guide.current?.close()}><X size={21} aria-hidden="true" /></button>
          </header>
          {guideOpen && <VaultGuide />}
        </div>
      </dialog>
    </section>
  )
}
