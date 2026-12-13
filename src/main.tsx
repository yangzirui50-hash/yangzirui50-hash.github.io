import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import './themes.css'

const host = document.getElementById('root')!
const fallback = host.querySelector<HTMLElement>('.static-folio')!

createRoot(host, {
  onUncaughtError(error) {
    console.error(error)
    // Keep the portfolio and demo available even after a fatal render failure.
    host.replaceChildren(fallback)
    const retry = fallback.querySelector('button')
    if (retry) retry.hidden = false
  },
}).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
