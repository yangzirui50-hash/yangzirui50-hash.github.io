const navigation = [
  { href: '#about', label: 'About' },
  { href: '#gallery', label: 'Gallery' },
  { href: '#projects', label: 'Projects' },
  { href: '#capabilities', label: 'Capabilities' },
  { href: '#contact', label: 'Contact' },
]

export default function SiteHeader() {
  return (
    <header className="site-header">
      <a className="wordmark" href="#top" aria-label="返回首屏">ZANE <span>/</span> 杨梓睿</a>
      <nav aria-label="主导航">
        <ul className="navigation-list">
          {navigation.map((item) => (
            <li key={item.href}><a href={item.href}>{item.label}</a></li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
