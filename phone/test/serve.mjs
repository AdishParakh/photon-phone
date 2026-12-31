// Lets a phone on the same Wi-Fi open the built page: node phone/test/serve.mjs [where to write what the phone reports]
// It hands out dist/phone and nothing else.
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
const root = path.join(import.meta.dirname, '../../dist/phone'), notes = process.argv[2], port = 5299
const list = () => new Map(fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => { const p = path.join(e.parentPath, e.name); return ['/' + path.relative(root, p), p] }))
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', wasm: 'application/wasm' }
http.createServer((q, s) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname)
  if (q.method === 'POST' && u === '/report') { let b = ''; q.on('data', (d) => { b += d; if (b.length > 1e4) q.destroy() }); q.on('end', () => { if (notes) fs.appendFileSync(notes, `${new Date().toISOString()} ${b.replace(/\s+/g, ' ')}\n`); s.writeHead(204).end() }); return }
  const p = list().get(u === '/' ? '/index.html' : u)
  if (!p || q.method !== 'GET') return s.writeHead(404).end()
  s.writeHead(200, { 'Content-Type': TYPES[p.split('.').pop()] ?? 'application/octet-stream', 'Content-Length': fs.statSync(p).size, 'Cache-Control': u === '/' ? 'no-cache' : u.startsWith('/tex/') ? 'max-age=86400' : 'max-age=3600' })
  fs.createReadStream(p).pipe(s)
}).listen(port, () => { for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`http://${a.address}:${port}`) })
