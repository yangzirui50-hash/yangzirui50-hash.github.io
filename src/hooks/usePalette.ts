import { useSyncExternalStore } from 'react'

export const palettes = [
  { id: 'ion', name: '离子紫' },
  { id: 'solar', name: '日冕橙' },
] as const
export type Palette = (typeof palettes)[number]['id']

const storageKey = 'zane-portfolio-palette'
const listeners = new Set<() => void>()

function getPalette(): Palette {
  return document.documentElement.dataset.palette === 'solar' ? 'solar' : 'ion'
}

// A shared artwork can preview a palette without changing the saved preference.
export function applyPalette(palette: Palette) {
  if (getPalette() === palette) return
  document.documentElement.dataset.palette = palette
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', palette === 'solar' ? '#100b0b' : '#090910')
  listeners.forEach(listener => listener())
}

function readPreference() {
  try {
    applyPalette(window.localStorage.getItem(storageKey) === 'solar' ? 'solar' : 'ion')
  } catch {
    // Browsing contexts that restrict storage keep their in-page selection.
  }
}

function syncStorage(event: StorageEvent) {
  if (event.key === storageKey || event.key === null) readPreference()
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    window.addEventListener('storage', syncStorage)
    readPreference()
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.removeEventListener('storage', syncStorage)
  }
}

function setPalette(palette: Palette) {
  applyPalette(palette)
  try {
    window.localStorage.setItem(storageKey, palette)
  } catch {
    // The current page still responds when persistent storage is unavailable.
  }
}

export function usePalette() {
  const palette = useSyncExternalStore(subscribe, getPalette, (): Palette => 'ion')
  return { palette, setPalette }
}
