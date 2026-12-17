import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { phaseAsset } from './scripts/phaseAsset'

export default defineConfig({
  base: './',
  worker: { format: 'es' },
  // Keep the DOM camera controls separate from the WebGL fallback. Three's
  // source modules let Rollup split the renderer off the normal worker path.
  resolve: { alias:[{ find:/^three$/, replacement:'three/src/Three.js' }] },
  plugins: [react(), phaseAsset(), {
    name: 'portfolio-entry',
    apply: 'build',
    // The classic head script runs before the app module. Reuse Vite's
    // hashed worker URL without a second asset or a fixed cache key.
    transformIndexHtml(html, { bundle }) {
      const file = Object.keys(bundle ?? {}).find(name => name.startsWith('assets/fluxWorker-'))
      if (file) html = html.replace('data-flow-src=""', `data-flow-src="./${file}"`)
      // Keep the full stylesheet downloading from the head. Only the
      // interactive app below the static first view needs to wait for it.
      const sheet = html.match(/<link rel="stylesheet"[^>]*>/)?.[0]
      if (!sheet) throw new Error('Missing portfolio stylesheet')
      return html.replaceAll('\r\n', '\n')
        .replace(sheet, sheet.replace('rel="stylesheet"', 'rel="preload" as="style"'))
        .replace('</body>', sheet.replace('<link ', '<link data-portfolio ') + '\n  </body>')
    },
  }],
  server: {
    port: 3000,
  },
})
