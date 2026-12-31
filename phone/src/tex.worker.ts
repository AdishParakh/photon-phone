/// <reference lib="webworker" />
import { Engine, type Built, type Files } from './engine'

// LaTeX runs in here, away from the page, so typing never waits for it.
const T = new URL(/* @vite-ignore */ `${import.meta.env.BASE_URL}tex/`, self.location.origin).href
const STORE = `photon-tex-${__TEX__.version}`
// What has to arrive before the first page. Biber follows quietly.
const FIRST = ['busytex.js', 'busytex.wasm', 'latex.pack'], total = FIRST.reduce((a, n) => a + __TEX__.sizes[n], 0)
let got = 0
const count = (name: string, n: number) => { if (FIRST.includes(name)) { got += n; postMessage({ type: 'got', got: Math.min(got, total), total }) } }

/** Fetch a part of LaTeX, or take it from the phone if it's been fetched before. */
async function part(name: string): Promise<Response> {
  const c = await self.caches?.open(STORE).catch(() => undefined), url = T + name, have = await c?.match(url)
  if (have) { count(name, __TEX__.sizes[name]); return have }
  const r = await fetch(url)
  if (!r.ok || !r.body) throw new Error(`LaTeX didn’t download (${name}, ${r.status}).`)
  const bits: Uint8Array[] = [], read = r.body.getReader()
  let n = 0
  for (;;) {
    const { done, value } = await read.read()
    if (done) break
    bits.push(value); n += value.length; count(name, value.length)
  }
  if (n !== __TEX__.sizes[name]) throw new Error(`LaTeX only partly downloaded (${name}). Check your connection and try again.`)
  const head = { 'Content-Type': name.endsWith('.wasm') ? 'application/wasm' : name.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }
  const all = new Response(new Blob(bits as BlobPart[]), { headers: head })
  await c?.put(url, all.clone()).catch(() => {})
  return all
}
const program = async (n: string) => (0, eval)(`${await (await part(n + '.js')).text()};${n}`)
const wasm = async (n: string) => WebAssembly.compile(await (await part(n + '.wasm')).arrayBuffer())

let biber: Promise<any> | undefined, engine: Promise<Engine> | undefined
const start = () => (engine ??= (async () => {
  got = 0
  // One at a time: a phone has little memory to spare.
  const tex = await program('busytex'), texWasm = await wasm('busytex'), pack = new Uint8Array(await (await part('latex.pack')).arrayBuffer())
  const e = await Engine.start({
    tex, texWasm, pack,
    biber: () => (biber ??= (async () => ({ make: await program('biber'), wasm: await wasm('biber'), data: URL.createObjectURL(await (await part('biber.data')).blob()) }))()),
  })
  postMessage({ type: 'ready' })
  // Fetched now so citations work with no connection later, but only started when a document needs them.
  if (self.caches) void (async () => { for (const n of ['biber.js', 'biber.wasm', 'biber.data']) await part(n) })().catch(() => {})
  return e
})().catch((e) => { engine = undefined; throw e }))

/** How fast this browser runs plain loops, in script and in WebAssembly. Slow here means it isn't compiling what it runs. */
function probe() {
  const t = performance.now()
  let x = 1
  for (let i = 0; i < 3e7; i++) x = (Math.imul(x, 1103515245) + 12345) | 0
  const js = performance.now() - t
  // (func (param i32) (result i32) (local i32) loop: x = x * 1103515245 + 12345, count down)
  const b = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 6, 1, 96, 1, 127, 1, 127, 3, 2, 1, 0, 7, 5, 1, 1, 102, 0, 0, 10, 36, 1, 34, 1, 1, 127, 3, 64, 32, 1, 65, 237, 156, 153, 142, 4, 108, 65, 185, 224, 0, 106, 33, 1, 32, 0, 65, 1, 107, 34, 0, 13, 0, 11, 32, 1, 11])
  const f = new WebAssembly.Instance(new WebAssembly.Module(b)).exports.f as (n: number) => number, u = performance.now()
  for (let i = 0; i < 30; i++) f(1e6)
  return { js: Math.round(js), wasm: Math.round(performance.now() - u), x: x & 1 }
}
let want: { id: number; root: string; project: string } | undefined, busy = false
// The page sends only what changed, so typing never copies every picture.
let mine: Files = {}, whose = ''
async function loop() {
  if (busy) return
  busy = true
  while (want) {
    const w = want
    want = undefined
    const send = (b: Built) => postMessage({ type: 'built', id: w.id, root: w.root, ...b })
    try { const e = await start(); send(await e.build({ ...mine }, w.root, w.project, send, () => !!want)) } catch (e) { postMessage({ type: 'broke', id: w.id, why: e instanceof Error ? e.message : String(e) }) }
  }
  busy = false
}
self.onmessage = async ({ data: d }) => {
  if (d.type === 'start') await start().catch((e) => postMessage({ type: 'broke', why: e.message }))
  else if (d.type === 'build') {
    if (d.project !== whose || d.files) { mine = {}; whose = d.project }
    Object.assign(mine, d.files, d.put)
    for (const p of d.drop ?? []) delete mine[p]
    want = d; void loop()
  }
  else if (d.type === 'probe') { const e = await start(); postMessage({ type: 'probe', ...probe(), heap: e.heap, times: e.times.splice(0) }) }
  else if (import.meta.env.DEV && d.type === 'run') postMessage({ type: 'run', why: (await start()).whyNot })
  else if (d.type === 'format') { const r = (await start()).format(); postMessage({ type: 'format', ...r }) }
}
