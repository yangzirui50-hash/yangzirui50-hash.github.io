import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, LoaderCircle, Rotate3D } from 'lucide-react'
import { usePalette } from '../hooks/usePalette'
import { previewBudget } from '../lib/previewBudget'
import './CharacterPreview.css'

const showroom = '/projects/qiaocheng/' + (import.meta.env.DEV ? 'index.html' : '')

type Mode = 'cover' | 'loading' | 'ready' | 'failed'

export default function CharacterPreview({ passive }: { passive: boolean }) {
  const { palette } = usePalette()
  const stage = useRef<HTMLDivElement>(null)
  const viewer = useRef<HTMLIFrameElement>(null)
  // A carousel pass only shows the transparent still. Deliberate navigation
  // opens the interactive exhibit unless data saving is enabled.
  const [canLoad] = useState(() => previewBudget() === 'full')
  const [choice, setMode] = useState<Mode>()
  const mode = choice ?? (!passive && canLoad ? 'loading' : 'cover')
  const [percent, setPercent] = useState<number>()
  const mounted = mode === 'loading' || mode === 'ready'
  const ready = mode === 'ready'

  useLayoutEffect(() => {
    if (ready) viewer.current?.contentWindow?.postMessage({ type:'qiao:theme', palette }, location.origin)
  }, [palette, ready])

  useLayoutEffect(() => {
    if (!mounted) return
    const wall=stage.current
    let timeout = window.setTimeout(() => setMode('failed'), 45000)
    function receive(event: MessageEvent) {
      if (event.origin !== location.origin || event.source !== viewer.current?.contentWindow) return
      if (event.data?.type === 'qiao:window' && wall) {
        const { x, y, tone } = event.data
        wall.style.setProperty('--key-x', x + '%')
        wall.style.setProperty('--key-y', y + '%')
        wall.style.setProperty('--light-angle', (90 + (50 - x) * .85) + 'deg')
        wall.dataset.tone = String(tone)
      } else if (event.data === 'qiao:ready') {
        clearTimeout(timeout)
        setMode('ready')
      } else if (event.data === 'qiao:error') setMode('failed')
      else if (event.data?.type === 'qiao:progress' && Number.isFinite(event.data.percent)) {
        clearTimeout(timeout)
        timeout = window.setTimeout(() => setMode('failed'), 45000)
        setPercent(Math.round(Math.max(0, Math.min(100, event.data.percent))))
      }
    }
    window.addEventListener('message', receive)
    return () => {
      clearTimeout(timeout)
      wall?.removeAttribute('style')
      wall?.removeAttribute('data-tone')
      window.removeEventListener('message', receive)
    }
  }, [mounted])

  function toggle() {
    setPercent(undefined)
    setMode(mounted ? 'cover' : 'loading')
  }

  return <figure className="exhibition-work character-work" aria-label="乔澄，实时三维肖像">
    <div ref={stage} className="exhibition-surface character-stage" data-mode={mode}>
      <div className="character-field">
        <img className="character-poster" fetchPriority={passive ? 'auto' : 'high'}
          src={'/projects/qiaocheng/r134-10/gallery-' + palette + '.webp'}
          alt="身穿黑色夹克的乔澄微微侧过脸，银白长发垂落在肩头。" aria-hidden={ready} draggable="false" />
        {mounted && <iframe ref={viewer} title="乔澄 3D，可旋转、缩放、切换发型与灯光"
          src={showroom + '?embed=1'} inert={!ready} onError={() => setMode('failed')} />}
      </div>
      <div className="exhibition-title">
        <span>三维角色</span>
        <h3>乔澄 <em lang="en">Qiao Cheng</em></h3>
        <p>岚津的吉他手</p>
      </div>
      <button type="button" className="character-toggle" onClick={toggle}
        aria-label={ready ? '关闭实时 3D' : mounted ? '取消加载模型' : undefined}
        aria-pressed={ready}
        title={ready ? '关闭实时 3D' : mounted ? '取消加载' : undefined}>
        {ready ? <><i aria-hidden="true" /><span><span className="toggle-label">实时 </span>3D</span></> : mounted ? <>
          <LoaderCircle size={16} aria-hidden="true" />载入模型{percent !== undefined && ' ' + percent + '%'}
        </> : <><Rotate3D size={18} aria-hidden="true" />{mode === 'failed' ? '重试 3D' : '开启实时 3D'}</>}
      </button>
    </div>
    <figcaption className="exhibition-caption">
      <p role="status">{ready ? <>
        <span className="character-desktop">拖动旋转，点选后滚轮缩放，按住 Alt 拖动调光。</span>
        <span className="character-touch">单指旋转，双指缩放。</span>
      </> : mode === 'failed' ? '模型载入失败，请检查网络和浏览器硬件加速。' : '角色设计与建模　杨梓睿 · AI 辅助'}</p>
      <div className="exhibition-links">
        <a className="character-enter" href={showroom}>进入完整展厅 <ArrowUpRight size={15} aria-hidden="true" /></a>
      </div>
    </figcaption>
  </figure>
}
