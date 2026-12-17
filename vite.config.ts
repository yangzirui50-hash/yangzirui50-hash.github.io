import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  worker: { format: 'es' },
  // Keep the DOM camera controls separate from the WebGL fallback. Three's
  // source modules let Rollup split the renderer off the normal worker path.
  resolve: { alias:[{ find:/^three$/, replacement:'three/src/Three.js' }] },
  plugins: [react()],
  server: {
    port: 3000,
  },
})
