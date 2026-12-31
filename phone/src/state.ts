import { signal } from '@preact/signals'
import { findTemplate, docFor } from '../../shared/ib'
import { findMore } from '../../shared/templates'
import { parseLog, type Diagnostic } from '../../server/texlog'
import type { Built, Files } from './engine'
import { count, type Words } from './words'
import * as store from './store'
import TexWorker from './tex.worker?worker'

export const doc = signal<store.Doc>(), files = signal<Files>({}), active = signal(''), view = signal<'write' | 'page'>('write'), sheet = signal<string>(), toast = signal('')
export const got = signal(0), stage = signal<'idle' | 'fetching' | 'starting' | 'ready' | 'broke'>('idle'), why = signal('')
export const busy = signal(false), stuck = signal(false), ok = signal(true), problems = signal<Diagnostic[]>([]), words = signal<Words>(), pdf = signal<Uint8Array>(), saved = signal(true), held = signal('')
export const say = (t: string) => { toast.value = t; setTimeout(() => { if (toast.value === t) toast.value = '' }, 4500) }
export const isText = (p: string) => /\.(tex|bib|sty|cls|txt|md|csv|dat|bst|def|tikz|ltx|clo|bbx|cbx|cfg)$/i.test(p)
export const texts = () => Object.fromEntries(Object.entries(files.value).filter((e): e is [string, string] => typeof e[1] === 'string'))
export const template = () => /^%\s*!(?:Photon|Galley) template\s*=\s*([\w-]+)/m.exec(String(files.value[doc.value?.root ?? ''] ?? ''))?.[1]
/** How many words the document is allowed, where its template says, and how many of its words count towards that. */
export function limit() { const id = template(), t = findTemplate(id), w = words.value; return { most: t ? docFor(t, doc.value!.root).limit : findMore(id)?.words, now: (w?.text ?? 0) + (t?.headers ? w?.headers ?? 0 : 0) } }

// If the phone closes the page for using too much memory, the note left here says what it was doing.
const NOTE = 'photon-doing', keep = { get: () => { try { return localStorage.getItem(NOTE) ?? '' } catch { return '' } }, set: (s: string) => { try { if (s) localStorage.setItem(NOTE, s); else localStorage.removeItem(NOTE) } catch { /* not allowed here */ } } }
const crashed = keep.get()
keep.set('')

let worker: Worker | undefined, id = 0, sentTo = '', sent: Files = {}, buildTimer = 0, saveTimer = 0, slow = 0
export function begin() {
  worker?.terminate()
  worker = new TexWorker(); sentTo = ''; stage.value = 'fetching'; why.value = ''; got.value = 0; busy.value = stuck.value = false
  const broke = (w: string) => { stage.value = 'broke'; why.value = w; busy.value = false; keep.set('') }
  worker.onerror = (e) => broke(e.message || 'LaTeX stopped unexpectedly.')
  worker.onmessage = ({ data: d }) => {
    if (d.type === 'got') { got.value = d.got / d.total; if (d.got >= d.total && stage.value === 'fetching') stage.value = 'starting' }
    else if (d.type === 'ready') { stage.value = 'ready'; if (busy.value && doc.value) keep.set(doc.value.id) }
    else if (d.type === 'broke') broke(d.why)
    else if (d.type === 'built') built(d)
  }
  worker.postMessage({ type: 'start' })
  if (doc.value) build()
}
const NOTYET = /\\usepackage(\[[^\]]*\])?\{(fontspec|unicode-math|polyglossia|luacode|xeCJK)\}|\\setmainfont|\\directlua/
export function build() {
  const d = doc.value
  if (!d || !worker || held.value === d.id) return
  const src = String(files.value[d.root] ?? '')
  if (NOTYET.test(src.replace(/(^|[^\\])%.*$/gm, '$1'))) { ok.value = false; busy.value = false; problems.value = [{ file: d.root, line: 1, severity: 'error', message: 'This document needs XeLaTeX or LuaLaTeX. The phone app will get those in a future update.' }]; return }
  busy.value = true
  const now = files.value, fresh = sentTo !== d.id, put = Object.fromEntries(Object.entries(now).filter(([p, v]) => fresh || sent[p] !== v)), drop = fresh ? [] : Object.keys(sent).filter((p) => !(p in now))
  sentTo = d.id; sent = now
  if (stage.value === 'ready') keep.set(d.id)
  clearTimeout(slow); stuck.value = false; slow = window.setTimeout(() => { stuck.value = busy.value && stage.value === 'ready' }, 40000)
  worker.postMessage({ type: 'build', id: ++id, project: d.id, root: d.root, ...(fresh ? { files: put } : { put, drop }) })
}
/** Give up on a build that never ends, such as a command that calls itself. */
export function stop() { const d = doc.value; if (d) held.value = d.id; begin(); say('Stopped. It builds again when you change something.') }
export let sync: Uint8Array | undefined
function built(b: Built & { id: number }) {
  if (b.id !== id || !doc.value) return
  if (b.pdf) { pdf.value = b.pdf; sync = b.sync }
  if (!b.settled) return
  clearTimeout(slow); busy.value = stuck.value = false; keep.set(''); ok.value = b.ok
  const all = parseLog(b.log, (p) => { const n = p.replace(/^\.\//, '').replace(/^\/work\//, ''); return n in files.value ? n : undefined }, doc.value.root)
  const bib = /^! (?:Biber|BibTeX): (.*)/m.exec(b.log)?.[1]
  problems.value = all.map((x) => { const m = /File [`‘']([^'’]+)['’] not found/.exec(x.message); return m ? { ...x, message: /\.(sty|cls)$/.test(m[1]) ? `The phone app doesn’t have ${m[1]} yet.` : `There’s no file called ${m[1]} in this document.` } : x }).concat(bib && !all.some((x) => x.severity === 'error') ? [{ file: doc.value.root, line: 1, severity: 'error', message: `Your sources couldn’t be read: ${bib}` }] : [])
  if (b.ok && b.pdf) void store.savePdf(doc.value.id, b.pdf).catch(() => {})
}

// ---------- changing and saving ----------
let put = new Set<string>(), drop = new Set<string>()
export function change(p: string, v: string | Uint8Array | undefined) {
  const d = doc.value
  if (!d) return
  const next = { ...files.value }
  if (v === undefined) { delete next[p]; drop.add(p); put.delete(p) } else { next[p] = v; put.add(p); drop.delete(p) }
  files.value = next; saved.value = false; held.value = ''
  clearTimeout(saveTimer); saveTimer = window.setTimeout(() => void flush(), 400)
  clearTimeout(buildTimer); buildTimer = window.setTimeout(() => { build(); recount() }, 300)
}
export const recount = () => { if (doc.value) words.value = count(texts(), doc.value.root) }
let saving: Promise<unknown> = Promise.resolve()
/** Write everything that changed to the phone. Runs just after typing stops, and at once when the app is put away. */
export function flush() {
  clearTimeout(saveTimer)
  const d = doc.value
  if (!d || saved.value) return saving
  const now = files.value, p = [...put].filter((x) => x in now), x = [...drop], next = { ...d, changed: Date.now(), words: limit().now }
  put = new Set(); drop = new Set(); saved.value = true
  doc.value = next
  return (saving = store.save(next, Object.fromEntries(p.map((k) => [k, now[k]])), x).catch((e) => {
    for (const k of p) put.add(k); for (const k of x) drop.add(k)
    if (doc.value?.id === d.id) { saved.value = false; saveTimer = window.setTimeout(() => void flush(), 3000) }
    say(`Not saved yet: ${e.message}`)
  }))
}
// Being put away or closed isn't a crash, so the note goes too.
const away = () => { void flush(); keep.set('') }
document.addEventListener('visibilitychange', () => { if (document.hidden) away() }); addEventListener('pagehide', away)

export const root = (f: Files) => { const t = Object.keys(f).filter((p) => /\.tex$/i.test(p) && /^[^%\n]*\\documentclass/m.test(String(f[p]))); return t.find((p) => /(^|\/)main\.tex$/i.test(p)) ?? t.sort((a, b) => a.split('/').length - b.split('/').length || a.length - b.length)[0] }
export async function create(name: string, f: Files) {
  const r = root(f)
  if (!r) throw new Error('There’s no LaTeX document in there. It needs a .tex file with \\documentclass in it.')
  const d: store.Doc = { id: store.newId(), name: name.trim() || 'Untitled', root: r, made: Date.now(), changed: Date.now() }
  await store.save(d, f)
  void navigator.storage?.persist?.().catch(() => false)
  location.hash = `/d/${d.id}`
}
export async function open(i: string) {
  await flush()
  const d = await store.readDoc(i)
  if (!d) { location.hash = ''; say('That document isn’t on this phone.'); return }
  const f = await store.readFiles(i)
  put = new Set(); drop = new Set(); id++
  pdf.value = undefined; sync = undefined; problems.value = []; ok.value = true; words.value = undefined; saved.value = true; view.value = 'write'
  held.value = crashed === i ? i : ''
  files.value = f; active.value = d.root; doc.value = d
  recount(); build()
  const old = await store.readPdf(i).catch(() => undefined)
  if (old && !pdf.value && doc.value?.id === i) pdf.value = old
}
export async function close() { await flush(); id++; doc.value = undefined; busy.value = false; sheet.value = undefined }
