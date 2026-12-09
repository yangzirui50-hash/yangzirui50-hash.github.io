import { useRef, useState } from 'react'
import { ArrowUpRight, Code2, Images, Play, X } from 'lucide-react'
import ShowcaseCarousel from '../components/ShowcaseCarousel'
import { parallaxViews } from '../data/exhibits'
import { mtg } from '../data/mtg'
import { projects } from '../data/portfolio'
import { usePalette } from '../hooks/usePalette'
import { useShowcaseAnchor } from '../hooks/useShowcaseAnchor'
import './projects.css'

const items = projects.map(project => ({ id: project.id, label: project.title }))
const anchors = Object.fromEntries(items.map(({ id }) => [id, id]))

function VaultPreview({ openFilm }: { openFilm: () => void }) {
  return (
    <button className="case-film-trigger" type="button" onClick={openFilm}
      aria-label="打开 MTG Vault 项目演示视频，2 分 54 秒" aria-haspopup="dialog">
      <span className="case-still" aria-hidden="true">
        <span className="case-print case-print-standard">
          <span className="case-print-window"><img src={mtg.poster} width="580" height="464" loading="lazy" decoding="async" alt="" /></span>
          <span className="case-print-number">2XM / #275</span>
        </span>
        <span className="case-print case-print-borderless">
          <span className="case-print-window"><img src={mtg.poster} width="580" height="464" loading="lazy" decoding="async" alt="" /></span>
          <span className="case-print-number">2XM / #362</span>
        </span>
      </span>
      <span className="case-film-bar">
        <span className="case-play-icon"><Play size={15} fill="currentColor" strokeWidth={0} aria-hidden="true" /></span>
        <span>观看项目演示</span>
        <span className="case-film-time">02:54</span>
      </span>
    </button>
  )
}

export default function Projects() {
  const { palette } = usePalette()
  const sitePreview = parallaxViews[palette]
  const player = useRef<HTMLDialogElement>(null)
  const [filmOpen, setFilmOpen] = useState(false)
  const [activeId, select] = useShowcaseAnchor('projects', anchors, mtg.id)
  const current = projects.find(project => project.id === activeId) ?? mtg
  const isVault = current.id === mtg.id
  const reserved = current.status === '规划中'
  const titleId = isVault ? 'mtg-title' : `${current.id}-title`

  function openFilm() {
    player.current?.showModal()
    setFilmOpen(true)
  }

  return (
    <section id="projects" className="case-index chapter" aria-labelledby="projects-heading">
      {items.map(({ id }) => <span key={id} id={id} className="case-anchor" aria-hidden="true" />)}
      <header className="section-header case-heading">
        <h2 id="projects-heading">Selected Projects</h2>
        <p>项目选集</p>
      </header>

      <ShowcaseCarousel items={items} activeId={activeId} onChange={select} ariaLabel="项目轮播" className="case-carousel">
        <article className="case-feature" aria-labelledby={titleId} data-project={current.id}>
          <div className="case-feature-copy">
            <p className="case-edition">
              {reserved ? current.status : <>独立开发 <span aria-hidden="true">/</span> {isVault ? `作品集版 ${mtg.edition}` : current.status}</>}
            </p>
            <h3 id={titleId}>{current.title}</h3>
            {!reserved && <>
              <p className="case-name">{current.chineseTitle}</p>
              <p className="case-description">{current.description}</p>
              <ul className="case-tags" aria-label="技术栈">
                {current.tags.map(tag => <li key={tag}>{tag}</li>)}
              </ul>
              {current.links.map(link => (
                <a key={link.href} className="case-gallery-link" href={link.href}
                  target={link.href.startsWith('https://') ? '_blank' : undefined}
                  rel={link.href.startsWith('https://') ? 'noreferrer' : undefined}>
                  {isVault ? <Images size={16} aria-hidden="true" /> : <Code2 size={16} aria-hidden="true" />}
                  {link.label}<ArrowUpRight size={15} aria-hidden="true" />
                </a>
              ))}
            </>}
          </div>
          {isVault ? <VaultPreview openFilm={openFilm} /> : reserved ? (
            <div className="case-reserved-preview" aria-hidden="true" />
          ) : (
            <a href="#top" className="case-film-trigger case-site-link">
              <span className="case-site-preview">
                <img src={sitePreview.src} width={sitePreview.width} height={sitePreview.height}
                  alt={sitePreview.alt} loading="lazy" decoding="async" />
              </span>
              <span className="case-film-bar">
                <span className="case-play-icon"><ArrowUpRight size={17} aria-hidden="true" /></span>
                <span>打开作品集首页</span>
              </span>
            </a>
          )}
        </article>
      </ShowcaseCarousel>

      <dialog className="case-film" ref={player} aria-labelledby="case-film-title" onClose={() => setFilmOpen(false)}
        onClick={event => { if (event.target === event.currentTarget) player.current?.close() }}>
        <div className="case-film-inner">
          <header><h3 id="case-film-title">{mtg.title} <span>/ 项目演示</span></h3><button type="button" aria-label="关闭项目演示" onClick={() => player.current?.close()}><X size={21} aria-hidden="true" /></button></header>
          {filmOpen && <video src={mtg.demo} controls playsInline preload="none" poster={mtg.poster} aria-label="MTG Vault 操作演示，普通话旁白，内嵌中文字幕" />}
          <footer><span>合成账本演示 · 普通话 / 中文字幕</span><span>卡图 © Wizards of the Coast LLC · Wizards / Scryfall</span></footer>
        </div>
      </dialog>
    </section>
  )
}
