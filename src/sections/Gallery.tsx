import { useMemo, useState } from 'react'
import { Grid2X2 } from 'lucide-react'
import { galleryAliases, galleryAnchors, getExhibits } from '../data/exhibits'
import type { ExhibitId, PhaseAngle } from '../data/exhibits'
import { artworks } from '../data/portfolio'
import { usePalette } from '../hooks/usePalette'
import { useFlowSettings } from '../hooks/useFlowSettings'
import { useShowcaseAnchor } from '../hooks/useShowcaseAnchor'
import ShowcaseCarousel from '../components/ShowcaseCarousel'
import FlowExhibit from './FlowExhibit'
import FoldExhibit from './FoldExhibit'
import PrintExhibit from './PrintExhibit'
import './Gallery.css'

export default function Gallery() {
  const { palette } = usePalette()
  const flow = useFlowSettings()
  const [id, select, deepLinkVersion] = useShowcaseAnchor<ExhibitId>('gallery', galleryAnchors, 'flow', galleryAliases)
  const items = useMemo(() => getExhibits(palette), [palette])
  const [angle, setAngle] = useState<PhaseAngle>('front')
  const [foldSplit, setFoldSplit] = useState(50)
  const [printView, setPrintView] = useState(0)
  const [printSplit, setPrintSplit] = useState(50)

  return <section id="gallery" className="visual-gallery chapter" aria-labelledby="gallery-heading">
    {[...Object.values(galleryAnchors), ...Object.keys(galleryAliases)].map(anchor =>
      <span className="vg-anchor" key={anchor} id={anchor} aria-hidden="true" />)}
    <header className="section-header vg-heading">
      <h2 id="gallery-heading">Visual Gallery</h2>
      <p>交互作品展厅</p>
    </header>
    <ShowcaseCarousel items={items} activeId={id} onChange={select} ariaLabel="画廊作品"
      deepLinkVersion={deepLinkVersion} getShareHash={item => galleryAnchors[item]}>
      {id === 'flow' && <FlowExhibit settings={flow} />}
      {id === 'fold' && <FoldExhibit angle={angle} setAngle={setAngle} split={foldSplit} setSplit={setFoldSplit} />}
      {id === 'mtg' && <PrintExhibit selected={printView} select={setPrintView} split={printSplit} setSplit={setPrintSplit} />}
    </ShowcaseCarousel>
    {artworks.length > 0 && <div className="vg-artworks">
      {artworks.map(art => <figure key={art.id}>
        <a href={art.src} aria-label={`查看${art.title}原图`}><img src={art.src} alt={art.alt} loading="lazy" /></a>
        <figcaption><Grid2X2 size={14} aria-hidden="true" /> {art.title} / {art.year}</figcaption>
      </figure>)}
    </div>}
  </section>
}
