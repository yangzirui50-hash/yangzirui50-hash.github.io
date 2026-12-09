type SectionHeaderProps = { title: string; chineseTitle: string }

export default function SectionHeader({ title, chineseTitle }: SectionHeaderProps) {
  return <header className="section-header"><h2>{title}</h2><p>{chineseTitle}</p></header>
}
