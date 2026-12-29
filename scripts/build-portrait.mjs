import { build } from 'vite'
import { resolve } from 'node:path'

// An independent entry keeps the character viewer out of the portfolio and
// worker bundles. Only the content-addressed viewer code joins the model files.
await build({
  configFile: false,
  root: resolve('projects/qiaocheng'),
  base: './',
  publicDir: false,
  build: {
    target: 'es2022',
    outDir: resolve('dist/projects/qiaocheng'),
    emptyOutDir: false,
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: { entryFileNames: 'qiao-3d-[hash].js', assetFileNames:'qiao-3d-[hash][extname]' }
    }
  }
})
