import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Check, Copy, Download, Github, Mail } from 'lucide-react'
import SectionHeader from '../components/SectionHeader'
import LightRibbon from '../components/LightRibbon'
import { portfolioFile, profile } from '../data/portfolio'

async function copyText(text: string) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Some embedded browsers expose Clipboard API but deny its use.
    }
  }

  const active = document.activeElement
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  try { return document.execCommand('copy') }
  finally {
    textarea.remove()
    if (active instanceof HTMLElement) active.focus({preventScroll:true})
  }
}

export default function Contact() {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (resetTimer.current) clearTimeout(resetTimer.current)
  }, [])

  const copyEmail = async () => {
    try {
      const copied = await copyText(profile.email)
      setCopyStatus(copied ? 'success' : 'error')
    } catch {
      setCopyStatus('error')
    }
    if (resetTimer.current) clearTimeout(resetTimer.current)
    resetTimer.current = setTimeout(() => setCopyStatus('idle'), 2400)
  }

  return (
    <section id="contact" className="content-section chapter" aria-label="Contact · 联系">
      <div className="contact-art"><LightRibbon /></div>
      <SectionHeader title="Contact" chineseTitle="联系我" />
      <p>想聊聊软件开发、视觉创作，或是一起做个项目？</p>
      <address className="contact-links">
        <a className="contact-email" href={`mailto:${profile.email}`}>{profile.email}<ArrowUpRight strokeWidth={1.6} aria-hidden="true" /></a>
        <div className="contact-actions">
          <a className="contact-primary" href={`mailto:${profile.email}`}><Mail size={16} aria-hidden="true" />发送邮件</a>
          <button type="button" className="copy-email" onClick={copyEmail}>
            {copyStatus === 'success' ? <Check size={16} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            {copyStatus === 'success' ? '已复制' : copyStatus === 'error' ? '请手动复制' : '复制邮箱'}
          </button>
          <a className="contact-secondary" href={profile.github} target="_blank" rel="noreferrer"><Github size={17} aria-hidden="true" />GitHub <ArrowUpRight size={14} aria-hidden="true" /></a>
          <a className="contact-secondary contact-pdf" {...portfolioFile} aria-label="下载单页 PDF 作品集">
            <Download size={16} aria-hidden="true" />单页 PDF
          </a>
        </div>
        <span className="sr-only" aria-live="polite">
          {copyStatus === 'success' ? '邮箱地址已复制' : copyStatus === 'error' ? '邮箱复制失败' : ''}
        </span>
      </address>
    </section>
  )
}
