import { useEffect, useRef } from 'react'

export default function ScrollProgress() {
  const barRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let frame = 0

    const update = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight
      const progress = scrollable > 0 ? Math.max(0, Math.min(window.scrollY / scrollable, 1)) : 0
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`
      frame = 0
    }

    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    // Keep the boundary policy stable during a fling. A new gesture at the
    // top can still use the browser's native pull-to-refresh.
    const rememberPosition = () => {
      document.documentElement.toggleAttribute('data-away-from-top', window.scrollY > 1)
    }
    if ('onscrollend' in document) {
      rememberPosition()
      document.addEventListener('scrollend', rememberPosition)
    }
    // Let the compositor track scrolling when a native timeline is available.
    let observer: ResizeObserver | undefined
    if (!CSS.supports('animation-timeline: scroll(root block)')) {
      update()
      observer = new ResizeObserver(scheduleUpdate)
      observer.observe(document.body)
      window.addEventListener('scroll', scheduleUpdate, { passive: true })
      window.addEventListener('resize', scheduleUpdate)
    }
    return () => {
      observer?.disconnect()
      document.removeEventListener('scrollend', rememberPosition)
      document.documentElement.removeAttribute('data-away-from-top')
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  return <div className="scroll-progress" aria-hidden="true"><span ref={barRef} /></div>
}
