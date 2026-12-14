// The browser percent-encodes non-ASCII IDs in shared URLs; DOM IDs keep their original text.
export function currentAnchorId() {
  const fragment = location.hash.slice(1).split('?', 1)[0]
  try {
    return decodeURIComponent(fragment)
  } catch {
    return fragment
  }
}

// Update the current history entry without jumping to it or replaying its settings.
// Native navigation (including Back/Forward) still fires a separate hashchange.
export function replaceAnchor(fragment: string) {
  const url = new URL(location.href)
  url.hash = fragment
  if (url.href === location.href) return
  history.replaceState(history.state, '', url)
  window.dispatchEvent(new Event('showcasechange'))
}
