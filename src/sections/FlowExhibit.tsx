import { useEffect, useState } from 'react'
import { Move, Pause, Play, RotateCcw } from 'lucide-react'
import FluxField from '../components/FluxField'
import { palettes, usePalette } from '../hooks/usePalette'

const motionPreference = '(prefers-reduced-motion: reduce)'
const initialStrength = .6

export default function FlowExhibit() {
  const [running, setRunning] = useState(() => !window.matchMedia(motionPreference).matches)
  const [strength, setStrength] = useState(initialStrength)
  const { palette, setPalette } = usePalette()
  const [resetKey, setResetKey] = useState(0)

  useEffect(() => {
    const media = window.matchMedia(motionPreference)
    const updateMotion = (event: MediaQueryListEvent) => {
      if (event.matches) setRunning(false)
    }
    media.addEventListener('change', updateMotion)
    return () => media.removeEventListener('change', updateMotion)
  }, [])

  function reset() {
    setStrength(initialStrength)
    setRunning(!window.matchMedia(motionPreference).matches)
    setResetKey(key => key + 1)
  }

  return (
    <article className="vg-live" aria-labelledby="vg-live-name" data-palette={palette} data-running={running}>
      <div className="vg-live-stage">
        <div className="vg-live-title">
          <span>实时生成艺术</span>
          <h3 id="vg-live-name">Vector <em>Bloom</em></h3>
        </div>
        <button className="vg-live-play" type="button" aria-label={running ? '暂停流场' : '播放流场'} onClick={() => setRunning(!running)}>
          {running ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          {running ? '暂停' : '播放'}
        </button>
        <div className="vg-live-art">
          <FluxField running={running} strength={strength} palette={palette} resetKey={resetKey} />
        </div>
        <p className="vg-live-hint"><Move size={15} aria-hidden="true" />拖动或按方向键，移动涡旋中心。</p>
        <p className="vg-live-still">当前浏览器显示作品静帧。</p>
      </div>
      <div className="vg-live-controls">
        <div className="vg-intensity">
          <label htmlFor="vg-strength">涡旋强度</label>
          <input id="vg-strength" type="range" min="0" max="100" step="1" value={Math.round(strength * 100)}
            aria-valuetext={`${Math.round(strength * 100)}%`} onChange={event => setStrength(Number(event.target.value) / 100)} />
          <output htmlFor="vg-strength">{Math.round(strength * 100)}%</output>
        </div>
        <fieldset className="vg-palette">
          <legend className="sr-only">流场与全站色彩主题</legend>
          {palettes.map(item => (
            <label key={item.id} className="vg-palette-option" data-tone={item.id} title={`全站切换为${item.name}`}>
              <input type="radio" name="vg-palette" value={item.id} checked={palette === item.id} onChange={() => setPalette(item.id)} />
              <span className="vg-swatch" aria-hidden="true" />
              {item.name}
            </label>
          ))}
        </fieldset>
        <button type="button" className="vg-live-reset" title="还原流场形态和强度" onClick={reset}><RotateCcw size={15} aria-hidden="true" />还原</button>
      </div>
    </article>
  )
}
