import { useMemo, useState } from 'react'
import { galleryAliases, galleryAnchors, galleryArtworks, getExhibits } from '../data/exhibits'
import type { PhaseAngle, Sculpture } from '../data/exhibits'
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
  const [id, select, deepLinkVersion] = useShowcaseAnchor<string>('gallery', galleryAnchors, 'flow', galleryAliases)
  const items = useMemo(() => getExhibits(palette), [palette])
  const artwork = galleryArtworks.get(id)
  const [angle, setAngle] = useState<PhaseAngle>('front')
  const [model, setModel] = useState<Sculpture>('phase')
  const [foldSplit, setFoldSplit] = useState(50)
  const [printView, setPrintView] = useState(0)
  const [printSplit, setPrintSplit] = useState(50)

  return <section id="gallery" className="visual-gallery chapter" aria-labelledby="gallery-heading">
    {[...Object.values(galleryAnchors), ...Object.keys(galleryAliases)].map(anchor =>
      <span className="vg-anchor" key={anchor} id={anchor} aria-hidden="true" />)}
    <ShowcaseCarousel items={items} activeId={id} onChange={select} ariaLabel="画廊作品"
      heading={<header className="section-header vg-heading"><h2 id="gallery-heading">Visual Gallery</h2><p>视觉画廊</p></header>}
      deepLinkVersion={deepLinkVersion} getShareHash={item => galleryAnchors[item]}>
      {id === 'flow' && <FlowExhibit settings={flow} />}
      {id === 'fold' && <FoldExhibit work={model} setWork={setModel} angle={angle} setAngle={setAngle} split={foldSplit} setSplit={setFoldSplit} />}
      {id === 'mtg' && <PrintExhibit selected={printView} select={setPrintView} split={printSplit} setSplit={setPrintSplit} />}
      {artwork && <figure className="gallery-image-work">
        <a href={artwork.src} aria-label={`查看《${artwork.title}》原图`}><img src={artwork.src} alt={artwork.alt} /></a>
        <figcaption><h3>{artwork.title}</h3><small>{[artwork.category, artwork.year].filter(Boolean).join(' · ')}</small>
          {artwork.description && <p>{artwork.description}</p>}
        </figcaption>
      </figure>}
    </ShowcaseCarousel>
  </section>
}
