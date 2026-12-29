import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, Rotate3D, LoaderCircle, X } from 'lucide-react'
import type { Project, ProjectLink } from '../data/portfolio'

type Props = {
  project: Project
  titleId: string
  poster: string
  embed: string
  alt: string
  link: ProjectLink
}

type Mode = 'cover' | 'loading' | 'ready' | 'failed'

// Vite's development server otherwise serves the portfolio SPA for a directory URL.
function exhibitUrl(url: string) {
  return import.meta.env.DEV ? url.replace(/\/(?=\?|$)/, '/index.html') : url
}

export default function CharacterPreview({ project, titleId, poster, embed, alt, link }: Props) {
  const viewer = useRef<HTMLIFrameElement>(null)
  const [mode, setMode] = useState<Mode>('cover')
  const [percent, setPercent] = useState<number>()
  const mounted = mode === 'loading' || mode === 'ready'
  const ready = mode === 'ready'

  useLayoutEffect(() => {
    if (!mounted) return
    // The iframe's load event precedes mesh decoding and lighting setup.
    // Reveal it only when the first rendered frame is available.
    function receive(event: MessageEvent) {
      if (event.origin !== location.origin || event.source !== viewer.current?.contentWindow) return
      if (event.data === 'qiao:ready') setMode('ready')
      if (event.data === 'qiao:error') setMode('failed')
      if (event.data?.type === 'qiao:progress' && Number.isFinite(event.data.percent)) {
        setPercent(Math.round(Math.max(0, Math.min(100, event.data.percent))))
      }
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [mounted])

  function toggle() {
    setPercent(undefined)
    setMode(mounted ? 'cover' : 'loading')
  }

  return <>
    <figure className="character-stage" data-mode={mode} data-swipe-zone="" aria-label="乔澄的实时 3D 模型">
      <div className="character-poster" aria-hidden={ready}>
        <img src={poster} alt={alt} width="1600" height="900" draggable="false" decoding="async" />
      </div>
      <button type="button" className="character-toggle" onClick={toggle}
        onKeyDown={event => { if (mounted && event.key === 'Escape') toggle() }}
        aria-label={ready ? '关闭实时 3D 预览' : mounted ? '取消加载模型' : undefined}
        title={ready ? '关闭预览' : undefined}>
        <span className="character-control">{ready ? <X size={17} strokeWidth={1.5} aria-hidden="true" /> : mounted ? <>
          <LoaderCircle size={17} strokeWidth={1.5} aria-hidden="true" />
          载入模型{percent !== undefined && ' ' + percent + '%'}<span>取消</span>
        </> : <>
          <Rotate3D size={20} strokeWidth={1.5} aria-hidden="true" />
          {mode === 'failed' ? '重新加载 3D' : '开启实时 3D'}
        </>}</span>
      </button>
      <span role="status" className={mode === 'failed' ? 'character-error' : 'sr-only'}>
        {ready ? '实时 3D 模型已就绪' : mounted ? '正在加载 3D 模型' :
          mode === 'failed' ? '请检查网络和浏览器硬件加速。' : ''}
      </span>
      {mounted && <iframe ref={viewer} src={exhibitUrl(embed)} title="乔澄 3D 预览，可旋转、缩放和调光"
        inert={!ready} allowFullScreen onError={() => setMode('failed')} />}
    </figure>
    <div className="character-intro">
      <p className="character-credit">人物肖像 <i aria-hidden="true" /> <span lang="en">Nº 01</span></p>
      <h3 id={titleId}>乔澄 <span lang="en">{project.title}</span></h3>
      <p className="character-note">
        {ready ? <>
          <span className="character-desktop">拖动旋转，滚轮缩放。按住 Alt 拖动调光。</span>
          <span className="character-touch">单指旋转，双指平移或缩放。轻触灯光图标切换光线。</span>
        </> : project.description}
      </p>
      <a className="case-film-trigger character-enter" href={exhibitUrl(link.href)}>
        {link.label} <ArrowUpRight size={19} strokeWidth={1.5} aria-hidden="true" />
      </a>
      <p className="character-byline"><strong>杨梓睿</strong> 角色设计与建模<span>AI 辅助</span></p>
    </div>
  </>
}
