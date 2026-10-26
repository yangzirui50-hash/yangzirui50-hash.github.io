import { useEffect } from 'react'

export function useSectionReveal() {
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('.content-section'))
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    sections.forEach((section) => section.classList.add('reveal-ready'))
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        })
      },
      { threshold: 0.08, rootMargin: '0px 0px -8% 0px' },
    )

    sections.forEach((section) => observer.observe(section))
    return () => {
      observer.disconnect()
      sections.forEach((section) => section.classList.remove('reveal-ready', 'is-visible'))
    }
  }, [])
}
