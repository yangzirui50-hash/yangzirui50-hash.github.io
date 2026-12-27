import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { phaseAsset } from './scripts/phaseAsset'

export default defineConfig({
  base: './',
  worker: {
    format: 'es',
    plugins: () => [{
      name: 'phase-direct',
      outputOptions(options) {
        // A second parser request would queue behind the whole mesh
        // on a congested connection. Iris still loads readers on demand.
        if ([...this.getModuleIds()].some(id => id.endsWith('/phaseWorker-direct.ts'))) {
          return { ...options, inlineDynamicImports:true }
        }
      },
    }],
  },
  // Keep the DOM camera controls separate from the WebGL fallback. Three's
  // source modules let Rollup split the renderer off the normal worker path.
  resolve: { alias:[{ find:/^three$/, replacement:'three/src/Three.js' }] },
  plugins: [react(), phaseAsset(), {
    name: 'portfolio-entry',
    apply: 'build',
    // Reuse the same hashed URLs for the optional first-view requests
    // and for subsequent on-demand imports in the application.
    transformIndexHtml(html, { bundle }) {
      const chunks = { flow:'fluxWorker', studio:'phaseWorker', direct:'phaseWorker-direct', camera:'phaseViewer' }
      for (const [key, chunk] of Object.entries(chunks)) {
        const file = Object.keys(bundle ?? {}).find(name => name.startsWith(`assets/${chunk}-`) &&
          name.endsWith('.js') && !(chunk === 'phaseWorker' && name.startsWith('assets/phaseWorker-direct-')))
        if (!file) throw new Error(`Missing ${chunk}`)
        let url = `./${file}`
        if (key === 'flow') {
          // Keep the small initial painter out of the model download queue.
          // Export, deep links and restricted browsers use the same file by URL.
          const painter = bundle?.[file]
          if (painter?.type !== 'asset') throw new Error('Missing inline painter')
          // Only escape URL delimiters, HTML attribute syntax and non-printable
          // characters. Escaping every JS operator bloats the critical document.
          const code = Buffer.from(painter.source).toString()
          url = 'data:text/javascript;charset=utf-8,' + code.replace(/[^\x21-\x7e]|[%#?<>&"]/gu, encodeURIComponent)
        }
        html = html.replace(`data-${key}-src=""`, `data-${key}-src="${url}"`)
      }
      // Queue the app and styles before the optional art requests, even
      // when a connection delivers its HTTP/2 responses one at a time.
      const sheet = html.match(/<link rel="stylesheet"[^>]*>/)?.[0]
      const app = html.match(/<script type="module"[^>]*src="[^"]+"[^>]*><\/script>/)?.[0]
      if (!sheet || !app) throw new Error('Missing portfolio entry')
      const preload = sheet.replace('rel="stylesheet"', 'rel="preload" as="style"')
      return html.replaceAll('\r\n', '\n')
        .replace(sheet, '').replace(app, '')
        .replace('<style>', `${preload}\n    ${app}\n    <style>`)
        .replace('</body>', sheet.replace('<link ', '<link data-portfolio ') + '\n  </body>')
    },
  }],
  server: {
    port: 3000,
  },
})
