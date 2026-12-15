import { useRef, useState } from 'react'
import { ArrowUpRight, BookOpen, Github, Play, Sparkles } from 'lucide-react'
import ShowcaseCarousel from '../components/ShowcaseCarousel'
import ProjectVisual from '../components/ProjectVisual'
import VaultCaseLink from '../components/VaultCaseLink'
import { parallaxViews } from '../data/exhibits'
import { mtg } from '../data/mtg'
import { projects } from '../data/portfolio'
import type { Project } from '../data/portfolio'
import { usePalette } from '../hooks/usePalette'
import { useShowcaseAnchor } from '../hooks/useShowcaseAnchor'
import VaultViewer, { type VaultMode } from './VaultViewer'
import './projects.css'

const isReserved = (project: Project) => project.reserved === true && project.status === '规划中'
const items = projects.map(project => ({ id: project.id, label: project.title, autoplay: !isReserved(project) }))
const anchors = Object.fromEntries(items.map(({ id }) => [id, id]))

function VaultPreview({ open }: { open: (mode: VaultMode) => void }) {
  return (
    <div className="case-media">
      <button className="case-gallery-link case-side-action" type="button" aria-haspopup="dialog" onClick={() => open('guide')}>
        <BookOpen size={17} aria-hidden="true" />示例账本
      </button>
      <button className="case-film-trigger" type="button" onClick={() => open('film')}
        aria-label="观看项目速览 00:45 · MTG Vault" aria-haspopup="dialog">
        <ProjectVisual scene="vault"><span className="case-overview-preview">
          <img src="/projects/mtg-vault/media/overview.webp" width="1440" height="900" loading="lazy" decoding="async"
            alt="MTG Vault 收藏概览，展示卡牌数量、参考估值及走势。" />
        </span></ProjectVisual>
        <span className="case-film-bar">
          <Play size={15} fill="currentColor" aria-hidden="true" />播放速览 <span className="case-film-time">00:45</span>
        </span>
      </button>
    </div>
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
  const opener = useRef<HTMLElement | null>(null)
  const [viewer, setViewer] = useState<VaultMode | null>(null)
  const [activeId, select, deepLinkVersion] = useShowcaseAnchor('projects', anchors, mtg.id)
  const current = projects.find(project => project.id === activeId) ?? projects[0]
  const isVault = current.id === mtg.id
  const isParallax = current.id === 'zy-parallax'
  const source = isParallax ? current.links.find(link => link.href.startsWith('https://github.com/')) : undefined
  const related = isParallax ? [{ label: '探索折面光场', href: '#gallery-fold' }, ...current.links.filter(link => link !== source)] : current.links
  const reserved = isReserved(current)
  const hasMedia = isVault || isParallax || reserved || Boolean(current.preview)
  const titleId = isVault ? 'mtg-title' : `${current.id}-title`

  function openViewer(mode: VaultMode) {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setViewer(mode)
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
              {isVault ? '个人软件项目' : isParallax ? <>独立开发 <span aria-hidden="true">/</span> {current.status}</> : current.status}
            </p>
            <h3 id={titleId}>{current.title}</h3>
            {(current.caseStudy || current.chineseTitle) && <p className="case-name">{current.caseStudy?.summary ?? current.chineseTitle}</p>}
            {!current.caseStudy && current.description && <p className="case-description">{current.description}</p>}
            {current.tags.length > 0 && <ul className="case-tags" aria-label="技术栈">
              {current.tags.map(tag => <li key={tag}>{tag}</li>)}
            </ul>}
          </div>
          {isVault ? <VaultPreview open={openViewer} /> : reserved ? (
            <div className="case-reserved-preview" aria-hidden="true" />
          ) : isParallax ? (
            <div className="case-media case-site">
              <a href="#gallery-flow" className="case-film-trigger case-site-link" aria-label="体验作品 · Vector Bloom">
                <ProjectVisual scene={palette}><span className="case-site-preview">
                  <img src={sitePreview.src} width={sitePreview.width} height={sitePreview.height}
                    alt={sitePreview.alt} loading="lazy" decoding="async" />
                </span></ProjectVisual>
                <span className="case-film-bar"><Sparkles size={17} aria-hidden="true" />体验作品</span>
              </a>
              {source && <a className="case-side-action" href={source.href} target="_blank" rel="noreferrer">
                <Github size={16} aria-hidden="true" />{source.label}<ArrowUpRight size={14} aria-hidden="true" />
              </a>}
            </div>
          ) : current.preview ? <ProjectImage preview={current.preview} /> : null}
          {!reserved && (current.caseStudy || related.length > 0) && (
            <div className="case-details">
              {current.caseStudy && <dl className="case-facts">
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
              </div>}
            </div>
          )}
        </article>
      </ShowcaseCarousel>

      {viewer && <VaultViewer initial={viewer} onClose={() => {
        setViewer(null)
        if (opener.current?.isConnected) opener.current.focus({ preventScroll:true })
      }} />}
    </section>
  )
}
