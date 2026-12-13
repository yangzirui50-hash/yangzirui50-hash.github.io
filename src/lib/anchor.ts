// The browser percent-encodes non-ASCII IDs in shared URLs; DOM IDs keep their original text.
export function currentAnchorId() {
  const fragment = location.hash.slice(1).split('?', 1)[0]
  try {
    return decodeURIComponent(fragment)
  } catch {
    return fragment
  }
}
