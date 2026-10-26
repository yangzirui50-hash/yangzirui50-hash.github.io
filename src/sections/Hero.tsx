import { practiceAreas, profile } from '../data/portfolio'

export default function Hero() {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-identity">
        <p className="eyebrow hero-eyebrow"><span aria-hidden="true" />PORTFOLIO / 2026</p>
        <h1 id="hero-title" aria-label={profile.englishName}>
          {profile.englishName.slice(0, -1)}<span>{profile.englishName.slice(-1)}</span>
        </h1>
        <p className="chinese-name">{profile.chineseName}</p>
        <ul className="role-list">
          {profile.roles.map((role, index) => (
            <li key={role}><span>0{index + 1}</span>{role}</li>
          ))}
        </ul>
        <p className="hero-statement">{profile.statement}</p>
        <a className="hero-cta" href="#projects"><span>查看项目</span><span aria-hidden="true">↓</span></a>
      </div>
      <aside className="exploration-index" aria-label="长期探索领域">
        <p className="eyebrow">FIELDS OF EXPLORATION</p>
        <ol>
          {practiceAreas.map((item) => (
            <li key={item.id}>
              <span>{item.id}</span>
              <p>{item.title}</p>
            </li>
          ))}
        </ol>
      </aside>
    </section>
  )
}
