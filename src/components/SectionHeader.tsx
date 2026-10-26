type SectionHeaderProps = {
  index: string
  title: string
  chineseTitle: string
}

export default function SectionHeader({ index, title, chineseTitle }: SectionHeaderProps) {
  return (
    <header className="section-header">
      <span>{index}</span>
      <div>
        <h2>{title}</h2>
        <p>{chineseTitle}</p>
      </div>
    </header>
  )
}
