import { useRef, useState } from 'react'
import { ArrowUpRight, Images, Minus, Play, Plus, X } from 'lucide-react'
import { mtg } from '../data/mtg'
import { projects } from '../data/portfolio'
import ProjectVisual from '../components/ProjectVisual'
import './projects.css'

export default function Projects() {
  const player = useRef<HTMLDialogElement>(null)
  const [filmOpen, setFilmOpen] = useState(false)

  function openFilm() {
    player.current?.showModal()
    setFilmOpen(true)
  }

  return (
    <section id="projects" className="case-index chapter" aria-labelledby="projects-heading">
      <header className="section-header case-heading">
        <h2 id="projects-heading">Selected Projects</h2>
        <p>项目选集</p>
      </header>

      <article id={mtg.id} className="case-feature" aria-labelledby="mtg-title">
        <div className="case-feature-copy">
          <p className="case-edition">独立开发 <span aria-hidden="true">/</span> 作品集版 {mtg.edition}</p>
          <h3 id="mtg-title">{mtg.title}</h3>
          <p className="case-name">{mtg.chineseTitle}</p>
          <p className="case-description">{mtg.description}</p>
          <p className="case-finding">同名的蛋白玛珂有多种印次。用系列和收藏编号分清版本，再把成本记到每一笔购入批次。找到旧收据后，就能回算那笔持仓的历史盈亏。</p>
          <ul className="case-tags" aria-label="技术栈">
            {mtg.tags.map(tag => <li key={tag}>{tag}</li>)}
          </ul>
          <a className="case-gallery-link" href={mtg.links[0].href}><Images size={16} aria-hidden="true" />{mtg.links[0].label}<ArrowUpRight size={15} aria-hidden="true" /></a>
        </div>
        <button className="case-film-trigger" type="button" onClick={openFilm} aria-label="打开 MTG Vault 项目演示视频，2 分 54 秒" aria-haspopup="dialog">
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
          <span className="case-film-bar"><span className="case-play-icon"><Play size={15} fill="currentColor" strokeWidth={0} aria-hidden="true" /></span><span>观看项目演示</span><span className="case-film-time">02:54</span></span>
        </button>
      </article>

      <div className="case-secondary">
        {projects.filter(project => project.id !== mtg.id).map(project => (
          <details className="case-row" key={project.id}>
            <summary>
              <h3>{project.title}</h3>
              <span className="case-row-name">{project.chineseTitle}</span>
              <span className="case-status">{project.status}</span>
              <span className="case-row-toggle" aria-hidden="true"><Plus size={18} /><Minus size={18} /></span>
            </summary>
            <div className="case-row-content">
              <div className="case-row-description">
                <p>{project.description}</p>
                <ul className="case-tags" aria-label="项目标签">{project.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
                {project.links.map(link => <a key={link.href} className="case-repo-link" href={link.href} target="_blank" rel="noreferrer">{link.label} <ArrowUpRight size={15} aria-hidden="true" /></a>)}
              </div>
              <ProjectVisual project={project} />
            </div>
          </details>
        ))}
      </div>

      <dialog className="case-film" ref={player} aria-labelledby="case-film-title" onClose={() => setFilmOpen(false)} onClick={event => { if (event.target === event.currentTarget) player.current?.close() }}>
        <div className="case-film-inner">
          <header><h3 id="case-film-title">{mtg.title} <span>/ 项目演示</span></h3><button type="button" aria-label="关闭项目演示" onClick={() => player.current?.close()}><X size={21} aria-hidden="true" /></button></header>
          {filmOpen && <video src={mtg.demo} controls playsInline preload="none" poster={mtg.poster} aria-label="MTG Vault 操作演示，普通话旁白，内嵌中文字幕" />}
          <footer><span>合成账本演示 · 普通话 / 中文字幕</span><span>卡图 © Wizards of the Coast LLC · Wizards / Scryfall</span></footer>
        </div>
      </dialog>
    </section>
  )
}
