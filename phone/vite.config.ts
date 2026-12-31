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
  plugins: [preact()],
  define: { __TEX__: JSON.stringify({ version: sum.digest('hex').slice(0, 10), sizes }), __REPORT__: JSON.stringify(process.env.PHOTON_REPORT === '1') },
  build: { outDir: path.join(import.meta.dirname, '../dist/phone'), emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 3000 },
  worker: { format: 'es' },
  // The build of pdf.js for older browsers: iPhones that haven't been updated lately can't run the usual one.
  resolve: { alias: [{ find: /^pdfjs-dist$/, replacement: 'pdfjs-dist/legacy/build/pdf.mjs' }, { find: /^pdfjs-dist\/build\/(pdf\.worker\.min\.mjs.*)$/, replacement: 'pdfjs-dist/legacy/build/$1' }] },
  optimizeDeps: { include: ['fflate'], entries: ['*.html'] },
})
