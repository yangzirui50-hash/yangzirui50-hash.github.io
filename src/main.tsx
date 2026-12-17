import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'

const host = document.getElementById('root')!
const fallback = host.querySelector<HTMLElement>('.static-folio')!

function showFallback() {
  delete fallback.dataset.starting
  delete fallback.dataset.linked
  host.replaceChildren(fallback)
  const retry = fallback.querySelector('button')
  if (retry) retry.hidden = false
}

function mount() {
  createRoot(host, {
    onUncaughtError(error) {
      console.error(error)
      showFallback()
    },
  }).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

// The body stylesheet precedes deferred module execution. Keep the working
// static links if it failed, instead of mounting an unstyled application.
const sheet = document.querySelector<HTMLLinkElement>('link[data-portfolio]')
if (sheet && !sheet.sheet) showFallback()
else if (!document.hidden && !fallback.hasAttribute('data-linked') && !performance.getEntriesByType('paint').length) {
  // On a cold GPU, let the browser submit the cover before compositing
  // the interactive scene. Start the app in the next task after layout.
  requestAnimationFrame(() => window.setTimeout(mount, 0))
} else mount()
