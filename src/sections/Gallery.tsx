import SectionHeader from '../components/SectionHeader'
import { artworks } from '../data/portfolio'

export default function Gallery() {
  return (
    <section id="gallery" className="content-section">
      <SectionHeader index="02" title="Gallery" chineseTitle="视觉画廊" />
      {artworks.length === 0 ? (
        <div className="gallery-empty">
          <div className="gallery-empty-copy">
            <p className="eyebrow">COLLECTION IN PREPARATION</p>
            <h3>首批作品，等待收录。</h3>
            <p>画廊结构已建立。后续作品将保留原始比例，并附有标题、年份、分类与创作说明。</p>
          </div>
          <div className="gallery-slot-map" aria-label="三个预留作品位置">
            {[1, 2, 3].map((slot) => (
              <div key={slot} className="gallery-slot">
                <span>0{slot}</span>
                <i aria-hidden="true">＋</i>
                <small>ARTWORK SLOT</small>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="gallery-grid">
          {artworks.map((artwork) => (
            <figure key={artwork.id}>
              <img src={artwork.src} alt={artwork.alt} loading="lazy" />
              <figcaption>{artwork.title} / {artwork.year}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  )
}
