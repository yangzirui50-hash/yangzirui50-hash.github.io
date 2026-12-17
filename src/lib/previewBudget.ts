const dataPreference = '(prefers-reduced-data: reduce)'

interface NetworkConnection extends EventTarget {
  saveData?: boolean
  effectiveType?: string
}

function connection() {
  return (navigator as Navigator & { connection?: NetworkConnection }).connection
}

export function previewBudget() {
  const network = connection()
  if (network?.saveData || ['slow-2g', '2g'].includes(network?.effectiveType ?? '') ||
    window.matchMedia(dataPreference).matches) return 'poster'
  return network?.effectiveType === '3g' ? 'procedural' : 'full'
}

export function observeDataPreference(update: () => void) {
  const network = connection()
  const media = window.matchMedia(dataPreference)
  network?.addEventListener?.('change', update)
  media.addEventListener('change', update)
  return () => {
    network?.removeEventListener?.('change', update)
    media.removeEventListener('change', update)
  }
}
