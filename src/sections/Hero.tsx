import { explorations, profile } from '../data/portfolio'

export default function Hero() {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-identity">
        <p className="eyebrow">PORTFOLIO / 2026</p>
        <h1 id="hero-title">{profile.englishName}</h1>
        <p className="chinese-name">{profile.chineseName}</p>
        <ul className="role-list">
          {profile.roles.map((role) => <li key={role}>{role}</li>)}
        </ul>
        <p className="hero-statement">{profile.statement}</p>
        <a href="#projects">查看项目 ↓</a>
      </div>
      <aside className="exploration-index" aria-label="当前探索方向">
        <p className="eyebrow">CURRENT EXPLORATIONS</p>
        <ol>
          {explorations.map((item) => (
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
