import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { editions, galleryAliases, galleryAnchors, galleryArtworks, getExhibits, phaseViews } from '../data/exhibits'
import type { PhaseAngle, Sculpture } from '../data/exhibits'
import { readGalleryLink, foldLink, printLink, colorLink, type ColorView } from '../lib/galleryLinks'
import { usePalette } from '../hooks/usePalette'
import { currentAnchorId, replaceAnchor } from '../lib/anchor'
import { useFlowSettings } from '../hooks/useFlowSettings'
import { useShowcaseAnchor } from '../hooks/useShowcaseAnchor'
import ShowcaseCarousel from '../components/ShowcaseCarousel'
import FlowExhibit from './FlowExhibit'
import FoldExhibit from './FoldExhibit'
import PrintExhibit from './PrintExhibit'
import './Gallery.css'
import ColorExhibit from './ColorExhibit'
import CharacterPreview from './CharacterPreview'

export default function Gallery() {
  const { palette } = usePalette()
  const [shared] = useState(readGalleryLink)
  const flow = useFlowSettings(shared?.id === 'flow' ? shared.view : undefined)
  const [id, select, deepLinkVersion] = useShowcaseAnchor<string>('gallery', galleryAnchors, 'flow', galleryAliases)
  const [automatic, setAutomatic] = useState(false)
  const change = useCallback((next: string, reason: 'auto' | 'manual' | 'resume') => {
    setAutomatic(reason !== 'manual')
    select(next, reason)
  }, [select])
  const items = useMemo(() => getExhibits(palette), [palette])
  const artwork = galleryArtworks.get(id)
  const fold = shared?.id === 'fold' ? shared.view : undefined
  const print = shared?.id === 'mtg' ? shared.view : undefined
  const [angle, setAngle] = useState<PhaseAngle>(fold?.angle ?? 'front')
  const [model, setModel] = useState<Sculpture>(fold?.work ?? 'phase')
  const [foldSplit, setFoldSplit] = useState(fold?.split ?? 50)
  const displayed = useRef<{ work: Sculpture; angle: PhaseAngle } | null>(null)
  const setDisplayed = useCallback((scene: typeof displayed.current) => { displayed.current = scene }, [])
  const [color, setColor] = useState<ColorView>(shared?.id === 'palette' ? shared.view : { swatch:5 })
  const colorView = { sample:color.sample ?? palette, swatch:color.swatch }
  const [printView, setPrintView] = useState(print?.selected ?? 0)
  const [printSplit, setPrintSplit] = useState(print?.split ?? 50)
  const nextImages = useMemo(() => {
    const next = items[(items.findIndex(item => item.id === id) + 1) % items.length].id
    if (id === 'qiaocheng' && !automatic) return
    if (next === 'fold') {
      const i = angle === 'front' ? 0 : 1
      return [phaseViews('ion', model)[i].src, phaseViews('solar', model)[i].src]
    }
    if (next === 'mtg' && printView === 0) return editions.map(edition => edition.image)
  }, [id, items, angle, model, printView, automatic])

  useEffect(() => {
    const follow = () => {
      const anchor = currentAnchorId()
      if (anchor === galleryAnchors.qiaocheng || anchor === 'qiaocheng') setAutomatic(false)
      const link = readGalleryLink()
      if (link?.id === 'palette') setColor(link.view)
      if (link?.id === 'fold') {
        setAngle(link.view.angle)
        setModel(link.view.work)
        setFoldSplit(link.view.split)
      } else if (link?.id === 'mtg') {
        setPrintView(link.view.selected)
        setPrintSplit(link.view.split)
      }
    }
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [])

  function share(item: string) {
    if (item === 'palette') return colorLink(colorView)
    if (item === 'fold') return foldLink({ ...(displayed.current ?? { work:model, angle }), split:foldSplit })
    if (item === 'mtg') return printLink({ selected:printView, split:printSplit })
    return encodeURIComponent(galleryAnchors[item])
  }

  return <section id="gallery" className="visual-gallery chapter" aria-labelledby="gallery-heading">
    {[...Object.values(galleryAnchors), ...Object.keys(galleryAliases)].map(anchor =>
      <span className="vg-anchor" key={anchor} id={anchor} aria-hidden="true" />)}
    <ShowcaseCarousel items={items} activeId={id} onChange={change} ariaLabel="画廊作品" mobileReveal nextImages={nextImages}
      heading={<header className="section-header vg-heading"><h2 id="gallery-heading">Visual Gallery</h2><p>视觉画廊</p></header>}
      deepLinkVersion={deepLinkVersion} getShareHash={id === 'flow' ? undefined : share}>
      {id === 'flow' && <FlowExhibit settings={flow} />}
      {id === 'qiaocheng' && <CharacterPreview passive={automatic} />}
      {id === 'fold' && <FoldExhibit work={model} setWork={setModel} angle={angle} setAngle={setAngle} split={foldSplit} setSplit={setFoldSplit} onDisplay={setDisplayed} />}
      {id === 'mtg' && <PrintExhibit selected={printView} split={printSplit} setSplit={setPrintSplit}
        select={selected => {
          setPrintView(selected)
          replaceAnchor(printLink({ selected, split:printSplit }))
        }} />}
      {id === 'palette' && <ColorExhibit view={colorView} select={view => {
        setColor(view)
        replaceAnchor(colorLink(view))
      }} />}
      {artwork && <figure className="gallery-image-work">
        <a href={artwork.src} aria-label={`查看《${artwork.title}》原图`}><img src={artwork.src} alt={artwork.alt} /></a>
        <figcaption><h3>{artwork.title}</h3><small>{[artwork.category, artwork.year].filter(Boolean).join(' · ')}</small>
          {artwork.description && <p>{artwork.description}</p>}
        </figcaption>
      </figure>}
    </ShowcaseCarousel>
  </section>
}
