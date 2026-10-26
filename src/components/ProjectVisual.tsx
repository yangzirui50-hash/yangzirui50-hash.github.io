import type { Project } from '../data/portfolio'
import './ProjectVisual.css'

export default function ProjectVisual({ project }: { project: Project }) {
  if (project.visual === 'ecosystem') {
    return (
      <div className="project-visual ecosystem-visual" aria-label="龙族项目规划中的内容生态结构图">
        <p className="visual-caption">PLANNED CONTENT ECOSYSTEM</p>
        <div className="ecosystem-map" aria-hidden="true">
          <strong>DRAGON<br />UNIVERSE</strong>
          <div className="ecosystem-nodes">
            <span>角色</span><span>势力</span><span>时间线</span><span>视觉设定</span>
          </div>
        </div>
      </div>
    )
  }

  const nodes = project.visual === 'site'
    ? ['About', 'Gallery', 'Projects', 'Capabilities', 'Contact']
    : project.tags

  return (
    <div className="project-visual site-visual" aria-label={`${project.chineseTitle}结构示意图`}>
      <p className="visual-caption">{project.visual === 'site' ? 'CURRENT SITE STRUCTURE' : 'PROJECT STRUCTURE'}</p>
      <div className="site-map" aria-hidden="true">
        <strong>{project.visual === 'site' ? 'ZANE / 杨梓睿' : project.title}</strong>
        <div className="site-nodes">
          {nodes.map((node, index) => <span key={node}><i>0{index + 1}</i>{node}</span>)}
        </div>
      </div>
    </div>
  )
}
