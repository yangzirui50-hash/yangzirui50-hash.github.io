import SectionHeader from '../components/SectionHeader'
import ProjectVisual from '../components/ProjectVisual'
import { projects } from '../data/portfolio'

export default function Projects() {
  return (
    <section id="projects" className="content-section">
      <SectionHeader index="03" title="Projects" chineseTitle="项目" />
      <div className="project-list">
        {projects.map((project) => (
          <article key={project.id} className="project-item">
            <div className="project-heading">
              <span className="project-number">{project.id}</span>
              <div>
                <h3>{project.title}</h3>
                <p>{project.chineseTitle}</p>
              </div>
              <span className="project-status"><i aria-hidden="true" />{project.status}</span>
            </div>
            <ProjectVisual project={project} />
            <p>{project.description}</p>
            <ul className="tag-list" aria-label="项目标签">
              {project.tags.map((tag) => <li key={tag}>{tag}</li>)}
            </ul>
            {project.links.length > 0 && (
              <div className="project-links">
                {project.links.map((link) => (
                  <a key={link.href} href={link.href} target="_blank" rel="noreferrer">{link.label} ↗</a>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}
