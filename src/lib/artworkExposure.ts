// One watcher for all live artwork and carousels. Dialogs can cover an item
// that still intersects the viewport, including inside another open dialog.
type Listener = (foreground: Element | null) => void
const listeners = new Set<Listener>()
let foreground: Element | null = null
let observer: MutationObserver | undefined
let scrollTimer = 0

// A motionless page and a scrolling page can expose exactly the same art.
// Notify only at the edges of a scroll, including on engines without scrollend.
function onScroll() {
  const starting = !scrollTimer
  window.clearTimeout(scrollTimer)
  scrollTimer = window.setTimeout(() => {
    scrollTimer = 0
    listeners.forEach(listener => listener(foreground))
  }, 120)
  if (starting) listeners.forEach(listener => listener(foreground))
}

function refresh() {
  const dialog = document.activeElement?.closest('dialog[open]') ?? document.querySelector('dialog[open]')
  foreground = dialog ?? document.fullscreenElement
  listeners.forEach(listener => listener(foreground))
}

export function observeArtworkExposure(artwork: HTMLElement, change: (exposed: boolean, scrolling: boolean) => void) {
  let previous: boolean | undefined
  let moving = false
  function update(view: Element | null) {
    const exposed = !document.hidden && (!view || view.contains(artwork))
    const scrolling = !view && !!scrollTimer
    if (exposed !== previous || moving !== scrolling) {
      previous = exposed
      moving = scrolling
      change(exposed, scrolling)
    }
  }
  if (!observer) {
    observer = new MutationObserver(records => {
      // Skip playhead text, slider readouts and all other ordinary DOM updates.
      if ((foreground && !foreground.isConnected) ||
          records.some(record => record.type === 'attributes' && record.target instanceof HTMLDialogElement)) refresh()
    })
    observer.observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['open'] })
    document.addEventListener('fullscreenchange', refresh)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('scroll', onScroll, { passive:true })
    refresh()
  }
  listeners.add(update)
  update(foreground)
  return () => {
    listeners.delete(update)
    if (listeners.size > 0) return
    observer?.disconnect()
    observer = undefined
    foreground = null
    document.removeEventListener('fullscreenchange', refresh)
    document.removeEventListener('visibilitychange', refresh)
    window.removeEventListener('scroll', onScroll)
    window.clearTimeout(scrollTimer)
    scrollTimer = 0
  }
}
