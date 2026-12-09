import { useEffect, useRef, useState } from 'react'
import SectionHeader from '../components/SectionHeader'
import { profile } from '../data/portfolio'

async function copyText(text: string) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Some embedded browsers expose Clipboard API but deny its use.
    }
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  const copied = document.execCommand('copy')
  textarea.remove()
  return copied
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
    <section id="contact" className="content-section" aria-label="Contact · 联系">
      <SectionHeader title="Contact" chineseTitle="联系" />
      <p>欢迎围绕软件开发、项目合作与视觉创作进行交流。</p>
      <address className="contact-links">
        <div className="contact-email">
          <span>EMAIL</span>
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
        </div>
        <div className="contact-actions">
          <a className="contact-primary" href={`mailto:${profile.email}`}>发送邮件 <span aria-hidden="true">↗</span></a>
          <a className="contact-secondary" href={profile.github} target="_blank" rel="noreferrer">GitHub <span aria-hidden="true">↗</span></a>
          <button type="button" className="copy-email" onClick={copyEmail}>
            {copyStatus === 'success' ? '已复制 ✓' : copyStatus === 'error' ? '复制失败，请手动复制' : '复制邮箱'}
          </button>
        </div>
        <span className="sr-only" aria-live="polite">
          {copyStatus === 'success' ? '邮箱地址已复制' : copyStatus === 'error' ? '邮箱复制失败' : ''}
        </span>
      </address>
    </section>
  )
}
