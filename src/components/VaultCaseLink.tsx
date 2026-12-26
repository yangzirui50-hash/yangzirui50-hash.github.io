import type { MouseEvent } from 'react'
import { ArrowRight, ReceiptText } from 'lucide-react'
import { mtg } from '../data/mtg'
import { replaceAnchor } from '../lib/anchor'
import './VaultCaseLink.css'

const [caseStudy] = mtg.links

// Both sections share one public URL. Keep the last view in this tab only.
export default function VaultCaseLink({ from, demo = false }: { from: string; demo?: boolean }) {
  function remember(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    replaceAnchor(from)
    try {
      sessionStorage.setItem('mtg-vault-return', from)
    } catch { /* Native Back still restores the fragment. */ }
  }

  if (demo) return <a className="case-side-action case-demo" href={caseStudy.href + '#demo'} onClick={remember}>
    <ReceiptText size={17} aria-hidden="true" />试算收据
  </a>
  return <a className="vault-case-link" href={caseStudy.href} onClick={remember}>
    {caseStudy.label}<ArrowRight size={16} aria-hidden="true" />
  </a>
}
