// One watcher for all live artwork and carousels. Dialogs can cover an item
// that still intersects the viewport, including inside another open dialog.
type Listener = (foreground: Element | null) => void
const listeners = new Set<Listener>()
let foreground: Element | null = null
let observer: MutationObserver | undefined

function refresh() {
  const dialog = document.activeElement?.closest('dialog[open]') ?? document.querySelector('dialog[open]')
  foreground = dialog ?? document.fullscreenElement
  listeners.forEach(listener => listener(foreground))
}

export function observeArtworkExposure(artwork: HTMLElement, change: (exposed: boolean) => void) {
  let previous: boolean | undefined
  function update(view: Element | null) {
    const exposed = !document.hidden && (!view || view.contains(artwork))
    if (exposed !== previous) {
      previous = exposed
      change(exposed)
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
  }
}
