import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  worker: { format: 'es' },
  // Keep the DOM camera controls separate from the WebGL fallback. Three's
  // source modules let Rollup split the renderer off the normal worker path.
  resolve: { alias:[{ find:/^three$/, replacement:'three/src/Three.js' }] },
  plugins: [react(), {
    name: 'portfolio-flow-entry',
    apply: 'build',
    // The classic head script runs before the app module. Reuse Vite's
    // hashed worker URL without a second asset or a fixed cache key.
    transformIndexHtml(html, { bundle }) {
      const file = Object.keys(bundle ?? {}).find(name => name.startsWith('assets/fluxWorker-'))
      return file ? html.replace('data-flow-src=""', `data-flow-src="./${file}"`) : html
    },
  }],
  server: {
    port: 3000,
  },
})
