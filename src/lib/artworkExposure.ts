// A modal covers background artwork even when the IntersectionObserver still
// reports that its canvas intersects the viewport.
export function observeArtworkExposure(artwork: HTMLElement, change: (exposed: boolean) => void) {
  const openDialogs: HTMLDialogElement[] = []
  let previous: boolean | undefined

  function refresh() {
    const open = Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]'))
    for (let i = openDialogs.length - 1; i >= 0; i--) {
      if (!open.includes(openDialogs[i])) openDialogs.splice(i, 1)
    }
    for (const dialog of open) if (!openDialogs.includes(dialog)) openDialogs.push(dialog)
    const focused = document.activeElement?.closest<HTMLDialogElement>('dialog[open]')
    const foreground = focused ?? openDialogs.at(-1) ?? document.fullscreenElement
    const exposed = !foreground || foreground.contains(artwork)
    if (exposed === previous) return
    previous = exposed
    change(exposed)
  }

  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes' && record.target instanceof HTMLDialogElement && record.target.open) {
        const index = openDialogs.indexOf(record.target)
        if (index >= 0) openDialogs.splice(index, 1)
        openDialogs.push(record.target)
      }
    }
    refresh()
  })
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] })
  document.addEventListener('fullscreenchange', refresh)
  refresh()
  return () => {
    observer.disconnect()
    document.removeEventListener('fullscreenchange', refresh)
  }
}
