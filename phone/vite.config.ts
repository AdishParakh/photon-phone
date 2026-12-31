import preact from '@preact/preset-vite'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'

// The size of each part of LaTeX, for the progress bar, and a name that changes whenever any part does.
const tex = path.join(import.meta.dirname, 'public/tex'), parts = ['busytex.js', 'busytex.wasm', 'latex.pack', 'biber.js', 'biber.wasm', 'biber.data']
const sum = crypto.createHash('sha256'), sizes: Record<string, number> = {}
for (const p of parts) if (fs.existsSync(path.join(tex, p))) { const b = fs.readFileSync(path.join(tex, p)); sizes[p] = b.length; sum.update(b) }

export default defineConfig({
  root: import.meta.dirname,
  base: process.env.PHOTON_BASE ?? '/',
  plugins: [preact(), {
    // Keeps the app itself on the phone, so it opens with no connection. LaTeX is kept separately by the worker.
    name: 'offline', apply: 'build', generateBundle(_o, b) {
      const shell = [...Object.keys(b).filter((f) => !/\.(ttf|woff)$/.test(f)), 'index.html', 'icon.svg', 'icon-180.png', 'icon-512.png', 'app.webmanifest'], h = crypto.createHash('sha256')
      for (const x of Object.values(b)) h.update(x.type === 'chunk' ? x.code : x.source)
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const KEEP = 'photon-app-${h.digest('hex').slice(0, 10)}', SHELL = ${JSON.stringify([...new Set(shell)])}
const at = (p) => new URL(p, self.registration.scope).href
self.addEventListener('install', (e) => e.waitUntil(caches.open(KEEP).then((c) => c.addAll(SHELL.map((p) => new Request(at(p), { cache: 'reload' }))))))
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('photon-app-') && k !== KEEP) await caches.delete(k); await self.clients.claim() })()))
self.addEventListener('message', (e) => { if (e.data === 'now') self.skipWaiting() })
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope) || e.request.url.includes('/tex/')) return
  e.respondWith(caches.open(KEEP).then(async (c) => (await c.match(e.request.mode === 'navigate' ? at('index.html') : e.request, { ignoreSearch: true })) || fetch(e.request)))
})
` })
    },
  }],
  define: { __TEX__: JSON.stringify({ version: sum.digest('hex').slice(0, 10), sizes }), __REPORT__: JSON.stringify(process.env.PHOTON_REPORT === '1') },
  build: { outDir: path.join(import.meta.dirname, '../dist/phone'), emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 3000 },
  worker: { format: 'es' },
  // The build of pdf.js for older browsers: iPhones that haven't been updated lately can't run the usual one.
  resolve: { alias: [{ find: /^pdfjs-dist$/, replacement: 'pdfjs-dist/legacy/build/pdf.mjs' }, { find: /^pdfjs-dist\/build\/(pdf\.worker\.min\.mjs.*)$/, replacement: 'pdfjs-dist/legacy/build/$1' }] },
  optimizeDeps: { include: ['fflate'], entries: ['*.html'] },
})
