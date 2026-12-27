import { useRef, useState, type KeyboardEvent } from 'react'
import { Monitor, Smartphone, Tablet, X, ZoomIn } from 'lucide-react'
import { usePalette } from '../hooks/usePalette'
import { profile, projects } from '../data/portfolio'
import './DeviceStudy.css'

const devices = [
  { id:'desktop', label:'电脑', width:1440, Icon:Monitor },
  { id:'tablet', label:'平板', width:768, Icon:Tablet },
  { id:'phone', label:'手机', width:390, Icon:Smartphone },
] as const

const scenes = [
  { id:'gallery', label:'视觉画廊', title:'Visual Gallery', edge:640,
    compare:'从 640 切到 641 px，看画面下方的「流场参数」如何展开成一排工具。', detail:'画布滑出视口后暂停绘制，把算力留给正在看的作品。' },
  { id:'projects', label:'精选项目', title:'Selected Projects', edge:720,
    compare:'从 720 切到 721 px，看试算入口如何从摘要下方移到说明左侧。', detail:'从首页按钮进入项目后，轮播暂停。读者可以看完验证结果再切换。' },
  { id:'home', label:'个人首页', title:'ZY Parallax', edge:720,
    compare:'从 720 切到 721 px，看雕塑如何从按钮下方移到作者介绍右侧。', detail:'先显示雕塑预览，再按需载入三维场景。旋转模型要等它就绪，读简介和跳转作品不用等。' },
] as const
type Scene = typeof scenes[number]

// Diagram breakpoints mirror Gallery.css, projects.css and App.css respectively.
function explain(scene: Scene['id'], width: number) {
  if (scene === 'gallery') {
    if (width <= 640) return ['把空间留给画面', '收起参数后，调色要多点一次，但整幅画面能先露出来，手指也有空间拖动光束。']
    if (width <= 1100) return ['让工具移出画布', '标题与操作移到画面上方，滑杆留在下方。调节时手指不会挡住光束。']
    return ['沿画面边缘操作', '标题和工具分列两侧，中心留给流场。调节下方参数时可以看清线条变化。']
  }
  if (scene === 'projects') {
    if (width <= 720) return ['先读摘要，再动手', '把职责和验证放到试算后面。读完项目要解决的问题，就能直接动手，不用滑过整段说明。']
    if (width <= 900) return ['让文字多占一点宽度', '保留双栏，把更多空间分给说明。缩短「账本速览」的名称，让三个入口仍能并排。']
    return ['把问题与演示放在一起', '左边直接试算，右边说明难点、实现与验证。读完规则就能动手核对。']
  }
  if (width <= 720) return ['先读到作者的名字', '名字、简介与入口排在雕塑上方。即使只看一屏，也能知道作品是谁做的。']
  if (width <= 860) return ['把导航独立成行', '导航移到标志下方，让每个入口都好点。作者信息与雕塑依然并排。']
  return ['让文字与雕塑相互呼应', '左边介绍作者并提供两条浏览路径，右边用光环预告可以探索的三维作品。']
}

// A fixed-height layout sketch keeps the focus on what reflows with width.
// It reuses the site's art without starting a second renderer or embedding the site.
function Sketch({ width, scene }: { width: number; scene: Scene }) {
  const { palette } = usePalette()
  const stacked = width <= 720
  const compact = width <= 640
  const wide = width > 1100
  const inset = Math.round(width * .055)
  const inner = width - 2 * inset
  const half = width <= 900 ? .46 : .52
  const mediaWidth = stacked ? inner : inner * half
  const actionY = stacked ? 575 : 650
  const mediaHeight = Math.min(mediaWidth / 1.6, stacked ? 238 : 420)
  return <svg className="study-sketch" aria-hidden="true" viewBox={`-6 -6 ${width + 12} 812`}>
    <rect x="0" y="0" width={width} height="800" rx={stacked ? 42 : 28} fill="var(--paper)" stroke="var(--accent)" strokeWidth="2" />
    <g transform={`translate(${inset} 0)`}>
      <text x="0" y="68" className="sketch-heading" fontSize={stacked ? 30 : 38}>ZY</text>
      <circle cx={inner - 24} cy="54" r="12" fill="var(--tip)" />
      <circle cx={inner - 64} cy="54" r="12" fill="var(--glint)" />
      <path d={width <= 860 ? `M0 108h${inner}` : `M${inner * .3} 54h${inner * .4}`}
        stroke="var(--edge)" strokeWidth="12" strokeDasharray={width <= 860 ? inner / 9 : inner / 22.5} />
      {scene.id === 'gallery' && <>
        <text y="180" fontSize={Math.min(52, width * .085)} className="sketch-heading">{scene.title}</text>
        <rect y="214" width={inner} height="540" rx="20" fill="var(--surface)" />
        <image className="sketch-art" href={`/media/vector-bloom-${palette}.webp`} x="4" y={wide ? 224 : 300} width={inner - 8} height={wide ? 438 : 360} />
        <text x="16" y="270" fontSize={compact ? 21 : 30} className="sketch-heading">Vector Bloom</text>
        <path d={`M${inner - 52} 246v24m14 0v-24`} stroke="var(--accent)" strokeWidth="7" />
        {compact ? <text x="18" y="719" fill="var(--accent)" fontSize="24">流场参数 ﹀</text>
          : <g strokeLinecap="round" strokeWidth="11">
            <path d={`M35 707h${inner * .23}`} stroke="var(--edge)" />
            <path d={`M${inner * .39} 707h${inner * .31}`} stroke="var(--accent)" />
            <circle cx={inner * .56} cy="707" r="14" fill="var(--ink)" />
            <path d={`M${inner * .81} 707h${inner * .14}`} stroke="var(--edge)" />
          </g>}
      </>}
      {scene.id === 'projects' && <>
        <text y="180" fontSize={Math.min(52, width * .076)} className="sketch-heading">{scene.title}</text>
        <image href="/projects/mtg-vault/media/overview.webp" y={actionY - mediaHeight - 8} width={mediaWidth} height={mediaHeight} />
        <g transform={`translate(${stacked ? 0 : inner * (half + .055)} ${stacked ? 250 : 297})`}>
          <text className="sketch-heading" fontSize={stacked ? 30 : 40}>{projects.find(p => p.id === 'mtg-vault')?.title}</text>
          <text y="46" fontSize={stacked ? 24 : 27}>万智牌收藏账本</text>
        </g>
        <g transform={`translate(0 ${actionY})`} fontSize={Math.min(mediaWidth / 15, 24)} textAnchor="middle">
          <rect width={mediaWidth} height="52" rx="12" fill="var(--surface-raised)" />
          <rect width={mediaWidth / 3} height="52" rx="12" fill="var(--accent)" />
          <text x={mediaWidth / 6} y="34" fill="var(--paper)">试算收据</text>
          <text x={mediaWidth / 2} y="34">界面导览</text>
          <text x={mediaWidth * 5 / 6} y="34">{mediaWidth > 510 ? '账本速览' : '速览'}</text>
        </g>
        <g transform={`translate(${stacked ? 0 : inner * (half + .055)} ${stacked ? 682 : 388})`}>
          {['职责', '难点', '实现', '验证'].map((item, i) => {
            const span = inner * (stacked ? .48 : .39)
            return <g key={item} transform={`translate(${stacked ? (i % 2) * inner * .52 : 0} ${(stacked ? Math.floor(i / 2) : i) * 54})`}>
              <text fontSize={stacked ? 20 : 24}>{item}</text>
              <path d={`M60 -7H${span}`} stroke="var(--edge)" strokeWidth="12" />
            </g>
          })}
        </g>
      </>}
      {scene.id === 'home' && <>
        <g transform={`translate(0 ${stacked ? 191 : 330})`}>
          <text fontSize={stacked ? 24 : 34}>{profile.chineseName} · {profile.fullName}</text>
          <text y={stacked ? 66 : 95} className="sketch-heading" fontStyle="italic"
            fontSize={stacked ? Math.min(58, width * .12) : width * .061} fill="var(--accent)">{scene.title}</text>
          <rect y={stacked ? 106 : 158} width={stacked ? 128 : 184} height="48" rx="24" fill="var(--soft-ink)" />
          <text x={stacked ? 64 : 92} y={stacked ? 138 : 190} textAnchor="middle" fontSize="22" fill="var(--paper)">精选项目</text>
          <text x={stacked ? 150 : 206} y={stacked ? 138 : 190} fontSize="22">探索画廊</text>
        </g>
        <image href={`/media/iris-${palette}-front-small.webp`} x={stacked ? 0 : inner * .5}
          y={stacked ? 362 : 154} width={stacked ? inner : inner * .5} height={stacked ? 384 : 550} />
      </>}
    </g>
  </svg>
}

function stepGroup(event: KeyboardEvent<HTMLDivElement>) {
  if (event.altKey || event.metaKey || event.ctrlKey) return
  const buttons = Array.from(event.currentTarget.querySelectorAll('button'))
  const index = buttons.indexOf(event.target as HTMLButtonElement)
  const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
  if (!step || index < 0) return
  event.preventDefault()
  const next = buttons[(index + step + buttons.length) % buttons.length]
  next.focus()
  next.click()
}

// A screenshot is only requested when its width, chapter and palette are visible.
function Screenshot({ src, description }: { src: string; description: string }) {
  const zoom = useRef<HTMLDialogElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  if (state === 'error') return <p role="alert" className="study-error">实图暂时无法载入，可切换到布局示意。</p>
  return <>
    <button className="study-photo" type="button" aria-label={'放大' + description} aria-haspopup="dialog"
      disabled={state === 'loading'} onClick={() => zoom.current?.showModal()}>
      <img src={src} alt={description} onLoad={() => setState('ready')} onError={() => setState('error')} />
      {state === 'loading' ? <span role="status">正在载入实图…</span> : <span><ZoomIn size={16} />放大</span>}
    </button>
    {state === 'ready' && <dialog ref={zoom} className="study-zoom" aria-label={description}
      onClick={event => { if (event.target === event.currentTarget) zoom.current?.close() }}>
      <header>
        <span>{description}</span>
        <button type="button" aria-label="关闭放大实图" onClick={() => zoom.current?.close()}><X size={19} /></button>
      </header>
      <div tabIndex={0} role="region" aria-label="滚动查看原图"><img src={src} alt={description} /></div>
    </dialog>}
  </>
}

export default function DeviceStudy({ photos }: { photos: boolean }) {
  const { palette } = usePalette()
  const [requested, resize] = useState(1440)
  const [scene, select] = useState<Scene>(scenes[0])
  const pair = [scene.edge, scene.edge + 1]
  const widths = [...devices.map(device => device.width), ...pair]
  const width = photos ? widths.reduce((a, b) => Math.abs(requested - a) <= Math.abs(requested - b) ? a : b) : requested
  const src = `/media/studies/${scene.id}-${palette}-${width}.webp`
  const [heading, reason] = explain(scene.id, width)
  const device = width <= 640 ? 'phone' : width <= 1100 ? 'tablet' : 'desktop'
  return <div className="study-body" data-device={device} data-scene={scene.id}>
    <div className="study-scenes" role="group" aria-label="选择对照板块" onKeyDown={stepGroup}>
      {scenes.map(item => <button type="button" key={item.id} aria-pressed={item === scene} onClick={() => select(item)}>
        {item.label}
      </button>)}
    </div>
    <div className="study-devices" role="group" aria-label="选择预设屏宽" onKeyDown={stepGroup}>
      {devices.map(({ Icon, id, label, width:w }) => <button type="button" key={id} aria-pressed={w === width}
        onClick={() => resize(w)} title={w + ' px'}><Icon size={17} aria-hidden="true" />{label}</button>)}
    </div>
    <div className="study-board">
      {photos ? <Screenshot key={src} src={src} description={`${scene.label} · ${width} px 实图`} />
        : <Sketch width={width} scene={scene} />}
    </div>
    {photos ? <div className="study-breaks" role="group" aria-label="比较临界宽度" onKeyDown={stepGroup}>
      <span>相差 1 px</span>
      {pair.map(w => <button type="button" key={w} aria-pressed={width === w} onClick={() => resize(w)}>
        {w} px
      </button>)}
    </div> : <label className="study-range">
      <span>拖动模拟屏宽</span>
      <input type="range" aria-label="拖动模拟屏宽" aria-valuetext={width + ' 像素'} className="art-range"
        min="320" max="1440" value={width} onChange={event => resize(event.target.valueAsNumber)} />
      <span>{width} px</span>
    </label>}
    <div className="study-caption" aria-live="polite" aria-atomic="true">
      <span>{scene.title} <i /> {photos ? width + ' px 实图' : '布局示意'}</span>
      <h4>{heading}</h4>
      <p>{reason}</p>
      <p>{photos ? scene.compare : scene.detail}</p>
    </div>
  </div>
}
