import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { flowLink, type ColorView } from '../lib/galleryLinks'
import './ColorExhibit.css'

// Palette Lab's six clusters on the original Vector Bloom PNGs. Points are
// representative locations in percent, not a claim of pixel-exact sampling.
const samples = {
  ion: {
    name: '离子紫',
    alt: '蓝色细束向上翻卷，展开成粉紫色的环形光场。',
    colors: [
      ['#0E0D1B', 54.4, 80.27, 85.01], ['#302649', 29.4, 40.13, 46.46],
      ['#693D7C', 9.1, 58.25, 56.27], ['#3D5E94', 3.4, 22.88, 61.44],
      ['#9E4A93', 2.1, 74.26, 70.44], ['#947BC6', 1.6, 43.37, 13.62],
    ],
  },
  solar: {
    name: '日冕橙',
    alt: '一束橙色光线自左下折向金色的右翼。',
    colors: [
      ['#1A0F10', 61.8, 33.08, 21.53], ['#503225', 11.4, 32.79, 54.9],
      ['#35201C', 10.5, 13.44, 63.35], ['#714B33', 7.7, 84.37, 30.79],
      ['#A55B3D', 4.9, 30.22, 79.97], ['#C89759', 3.8, 59.68, 50.68],
    ],
  },
} as const

function CopyColor({ hex }: { hex: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle')
  const timer = useRef(0)
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(hex)
      if (!field.current) return
      setStatus('copied')
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setStatus('idle'), 2000)
    } catch {
      setStatus('manual')
      field.current?.focus({ preventScroll:true })
      field.current?.select()
    }
  }
  return <div className="color-readout">
    <input ref={field} readOnly value={hex} aria-label="当前色值" onFocus={event => event.target.select()} />
    <button type="button" onClick={copy} aria-live="polite">
      {status === 'copied' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
      {status === 'copied' ? '已复制' : status === 'manual' ? '请手动复制' : '复制色值'}
    </button>
  </div>
}

type Props = { view: Required<ColorView>; select: (view: Required<ColorView>) => void }

export default function ColorExhibit({ view: { sample, swatch }, select }: Props) {
  const { alt, colors } = samples[sample]
  const [hex, , x, y] = colors[swatch]
  const source = flowLink({
    shape:sample === 'ion' ? 'bloom' : 'wings', palette:sample, strength:.92,
    moment:{ time:9.6, x:.51, y:.46, spin:1.12 },
  })
  return <figure className="color-study exhibition-work">
    <div className="color-field" style={{ backgroundColor:colors[0][0] }}>
      <div className="exhibition-title"><span>Palette Lab</span><h3>光谱取样</h3></div>
      <div className="exhibition-switch" role="group" aria-label="选择取色样片">
        {(['ion', 'solar'] as const).map(id =>
          <button key={id} type="button" aria-pressed={sample === id}
            onClick={() => select({ sample:id, swatch })}>{samples[id].name}</button>)}
      </div>
      <div className="color-plate">
        <div>
          <img key={sample} src={'/media/palette-lab/' + sample + '.webp'} width="948" height="663" alt={alt} />
          <i aria-hidden="true" style={{ left:x+'%', top:y+'%', backgroundColor:hex }} />
        </div>
      </div>
      <div className="color-spectrum">
        <div className="color-ratio" aria-hidden="true">
          {colors.map(([color, ratio]) => <span key={color} style={{ backgroundColor:color, flex:ratio }} />)}
        </div>
        <div className="color-swatches" role="group" aria-label="选择色组，查看对应位置和估算占比">
          {colors.map(([color, ratio], index) => (
            <button type="button" key={index} data-swatch={color} aria-pressed={index === swatch}
              onClick={() => select({ sample, swatch:index })}>
              <span style={{ backgroundColor:color }}>{index === swatch && <Check size={16} aria-hidden="true" />}</span>
              <strong>{color}</strong><small>{ratio.toFixed(1)}%</small>
            </button>
          ))}
        </div>
        <CopyColor key={hex} hex={hex} />
      </div>
    </div>
    <figcaption className="exhibition-caption">
      <p>点选色块，查看它在 Vector Bloom 中的代表位置。占比为估算值。</p>
      <div className="exhibition-links">
        <a href={'#' + source}>查看光场原作 <ArrowUpRight size={14} /></a>
        <a href="#palette-lab">所属项目 · Palette Lab <ArrowUpRight size={14} /></a>
      </div>
    </figcaption>
  </figure>
}
