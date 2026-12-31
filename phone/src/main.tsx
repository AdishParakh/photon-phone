import { redo, undo } from '@codemirror/commands'
import { effect, signal } from '@preact/signals'
import { gunzipSync, zipSync, unzipSync, strToU8, strFromU8 } from 'fflate'
import { render, type ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { flatten } from '../../shared/check'
import { FAMILIES, familyOf, files as ibFiles, findTemplate, LOOKS, type Look } from '../../shared/ib'
import type { More } from '../../shared/college'
import { BY, CATS, findMore, type Cat } from '../../shared/templates'
import { forward, inverse, parseSynctex } from '../../server/synctex'
import { Icon } from '../../web/src/icons'
import { PdfView, pdfjs } from '../../web/src/pdf'
import type { Files } from './engine'
import { block, cursor, ed, find, go, has, mount, need, show, sources, top, type } from './editor'
import * as S from './state'
import * as store from './store'
import 'katex/dist/katex.min.css'
import './style.css'

const { doc, files, sheet } = S, docs = signal<store.Doc[]>(), update = signal<ServiceWorker>()
const load = () => store.listDocs().then((l) => { docs.value = l }, (e) => { docs.value = []; S.say(`Your documents couldn’t be opened: ${e.message}`) })
const nice = (n: number) => n.toLocaleString('en'), hold = (e: Event) => e.preventDefault()
const phone = /iPhone|iPod/.test(navigator.userAgent), app = matchMedia('(display-mode: standalone)').matches || !!(navigator as { standalone?: boolean }).standalone
const here = signal(app || !phone || localStorage.getItem('photon-here') === '1')

function Sheet({ title, children }: { title: string; children: ComponentChildren }) {
  const el = useRef<HTMLDialogElement>(null)
  useEffect(() => { el.current!.showModal(); return () => el.current?.close() }, [])
  return <dialog ref={el} class="sheet" aria-label={title} onCancel={(e) => { e.preventDefault(); sheet.value = undefined }} onClick={(e) => { if (e.target === el.current) sheet.value = undefined }}>
    <div class="in"><div class="head"><h2>{title}</h2><button class="round" aria-label="Close" onClick={() => { sheet.value = undefined }}><Icon n="x" /></button></div>{children}</div></dialog>
}
const Row = ({ n, t, d, ok, red }: { n: string; t: string; d?: string; ok: () => unknown; red?: boolean }) => <button class={`row ${red ? 'red' : ''}`} onClick={() => void ok()}><Icon n={n} s={21} /><span>{t}{d && <small>{d}</small>}</span></button>
const later = (what: string) => () => { sheet.value = undefined; S.say(`${what} is coming in a future update.`) }

// ---------- sharing and bringing in ----------
const fileName = (s: string) => s.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'Document'
async function share(name: string, data: Uint8Array, mime: string) {
  const f = new File([data as BlobPart], name, { type: mime })
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }) } catch (e) { if ((e as Error).name !== 'AbortError') S.say('The share menu didn’t open. Try again.') } return }
  const a = document.createElement('a'), u = URL.createObjectURL(f)
  a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000)
}
const zip = (f: Files) => zipSync(Object.fromEntries(Object.entries(f).map(([p, v]) => [p, typeof v === 'string' ? strToU8(v) : v])))
const PICTURE = /\.(png|jpe?g|pdf)$/i
async function shrink(f: File): Promise<[Uint8Array, string]> {
  const pic = await createImageBitmap(f, { imageOrientation: 'from-image' }).catch(() => { throw new Error('That picture couldn’t be read.') }), k = Math.min(1, 2000 / Math.max(pic.width, pic.height)), c = document.createElement('canvas'), png = f.type === 'image/png'
  c.width = Math.round(pic.width * k); c.height = Math.round(pic.height * k); c.getContext('2d')!.drawImage(pic, 0, 0, c.width, c.height); pic.close()
  const b = await new Promise<Blob | null>((r) => c.toBlob(r, png ? 'image/png' : 'image/jpeg', 0.85)); c.width = 0
  if (!b) throw new Error('That picture couldn’t be read.')
  return [new Uint8Array(await b.arrayBuffer()), png ? 'png' : 'jpg']
}
async function bring(f: File) {
  if (/\.docx?$/i.test(f.name)) return S.say('Bringing in Word and Google Docs is coming in a future update. The Mac app can do it now.')
  const data = new Uint8Array(await f.arrayBuffer()), name = f.name.replace(/\.\w+$/, '')
  let got: Files = {}
  if (/\.zip$/i.test(f.name)) {
    let size = 0
    const all = unzipSync(data, { filter: (x) => { if (/(^|\/)(__MACOSX|\.git|\.DS_Store)|\/$|\.(aux|log|synctex\.gz|fls|fdb_latexmk|bcf|run\.xml|blg|toc|out)$/.test(x.name)) return false; if ((size += x.originalSize) > 150e6) throw new Error('That project is too big for the phone app.'); return true } })
    const names = Object.keys(all).filter((n) => !n.split('/').includes('..')), dir = names.length && names.every((n) => n.includes('/') && n.split('/')[0] === names[0].split('/')[0]) ? names[0].split('/')[0].length + 1 : 0
    for (const n of names) got[n.slice(dir).replace(/^\/+/, '')] = S.isText(n) ? strFromU8(all[n]) : all[n]
  } else if (/\.tex$/i.test(f.name)) got = { 'main.tex': strFromU8(data) }
  else return S.say('Choose a .zip of a project, or a .tex file.')
  await S.create(name, got)
}
const tried = async (f: () => Promise<unknown>) => { try { await f() } catch (e) { S.say((e as Error).message) } }

// ---------- home ----------
const when = (t: number) => { const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return d <= 0 ? new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : d === 1 ? 'Yesterday' : new Date(t).toLocaleDateString([], { day: 'numeric', month: 'short' }) }
const picked = signal<store.Doc>(), start = signal('')
function Home() {
  const pick = useRef<HTMLInputElement>(null), l = docs.value
  useEffect(() => { void load() }, [])
  const make = (id = '') => { start.value = id; sheet.value = 'new' }
  return <div class="home"><header><img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" /><h1>Photon</h1></header>
    <main>
      <Ready />
      {update.value && <p class="note">A new version is ready. <button onClick={() => update.value!.postMessage('now')}>Update</button></p>}
      <div class="two"><button class="main" onClick={() => make()}><Icon n="plus" />New</button><button class="plain" onClick={() => pick.current!.click()}><Icon n="down" />Bring in</button></div>
      <input ref={pick} type="file" hidden onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) void tried(() => bring(f)) }} />
      {l && !l.length && <><h2>Start with</h2>{['report', 'essay', 'notes', 'slides', 'cv'].map((id) => findMore(id)).filter((m) => !!m).map((m) => <Row n="files" t={m.name} d={m.about} ok={() => make(m.id)} />)}</>}
      {!!l?.length && <><h2>Your documents</h2><ul class="docs">{l.map((d) => <li><a href={`#/d/${d.id}`}><span class="cover">{d.cover ? <img src={d.cover} alt="" /> : <Icon n="files" s={30} />}</span><b>{d.name}</b><small>{when(d.changed)}{d.words ? ` · ${nice(d.words)} words` : ''}</small></a><button class="round" aria-label={`More for ${d.name}`} onClick={() => { picked.value = d; sheet.value = 'doc' }}>•••</button></li>)}</ul></>}
      <p class="fine">Your documents stay on this phone. Share a copy now and then to keep a backup. <a href="https://github.com/AdishParakh/photon-phone">Code and licences</a></p>
    </main></div>
}
function Ready() {
  const s = S.stage.value, mb = ['busytex.js', 'busytex.wasm', 'latex.pack'].reduce((a, n) => a + __TEX__.sizes[n], 0) / 1048576
  if (s === 'ready' || s === 'idle') return null
  return <div class="ready" role="status">{s === 'broke' ? <><b>LaTeX didn’t start.</b> {S.why.value} <button onClick={S.begin}>Try again</button></> : <>{s === 'starting' ? 'Starting LaTeX…' : `Getting LaTeX ready: ${Math.round(S.got.value * mb)} of ${Math.round(mb)} MB`}<progress max={1} value={S.got.value} /></>}</div>
}
function Install() {
  return <div class="install"><img src={`${import.meta.env.BASE_URL}icon-180.png`} alt="" /><h1>Put Photon on your Home Screen</h1><p>It opens like an app, works offline and keeps your documents safe. Safari can clear a website’s documents if you don’t visit for a week.</p>
    <ol><li>Tap the <b>Share</b> button in Safari. If you don’t see it, tap <b>•••</b> first.</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open Photon from your Home Screen.</li></ol>
    <button class="txt" onClick={() => { localStorage.setItem('photon-here', '1'); here.value = true; S.begin() }}>Use it here in Safari instead</button></div>
}
function DocSheet() {
  const d = picked.value!, [name, set] = useState(d.name), [sure, setSure] = useState(false)
  const done = () => { sheet.value = undefined; void load() }
  return <Sheet title={d.name}><label class="lab">Name<input value={name} onInput={(e) => set(e.currentTarget.value)} onBlur={() => { if (name.trim() && name !== d.name) void store.saveDetails(d.id, { name: name.trim() }).then(load) }} /></label>
    <Row n="share" t="Share the whole project" d="A .zip that opens in Overleaf or on a Mac" ok={async () => share(`${fileName(name)}.zip`, zip(await store.readFiles(d.id)), 'application/zip')} />
    <Row n="files" t="Make a copy" ok={() => tried(async () => { await store.save({ ...d, id: store.newId(), name: `${name} copy`, made: Date.now(), changed: Date.now() }, await store.readFiles(d.id)); done() })} />
    {sure ? <div class="sure"><p>Delete “{d.name}” from this phone? This can’t be undone.</p><button class="main bad" onClick={() => void tried(async () => { await store.remove(d.id); done() })}>Delete it</button></div> : <Row red n="bin" t="Delete" ok={() => setSure(true)} />}</Sheet>
}
function New() {
  const first = findMore(start.value), [cat, setCat] = useState<string>(first ? CATS.find(([c]) => BY[c].includes(first))![0] : 'general'), [id, setId] = useState(first?.id ?? ''), [opt, setOpt] = useState(first?.options?.[1][0][0] ?? ''), [look, setLook] = useState<Look>('ib'), [kind, setKind] = useState('ia'), [name, setName] = useState(first?.name ?? ''), [own, setOwn] = useState(false), [q, setQ] = useState('')
  const m = cat !== 'ib' ? findMore(id) : undefined, t = cat === 'ib' ? findTemplate(id) : undefined, fam = t && familyOf(t.id), word = q.trim().toLowerCase()
  const ibName = (x: string) => { const y = findTemplate(x)!; return y.kind === 'core' ? y.subject.replace(':', ',') : `${y.subject.replace(/:.*/, '')} ${y.kind === 'ia' ? 'IA' : 'EE'}` }
  const choose = (x: More, c: string) => { setCat(c); setId(x.id); setOpt(x.options?.[1][0][0] ?? ''); if (!own) setName(x.name) }, ib = (x: string) => { setCat('ib'); setId(x); if (!own) setName(ibName(x)) }
  const make = () => tried(async () => { const n = name.trim() || 'Untitled'; await S.create(n, m ? m.make(n, opt) : t ? ibFiles(t, n, look) : { 'main.tex': `\\documentclass[a4paper, 11pt]{article}\n\\usepackage[T1]{fontenc}\n\\usepackage[margin=2.5cm]{geometry}\n\\usepackage{amsmath, amssymb, graphicx}\n\n\\title{${n.replace(/([&%$#_{}])/g, '\\$1')}}\n\\date{\\today}\n\n\\begin{document}\n\\maketitle\n\n\\section{Introduction}\n\n\n\\end{document}\n` }); sheet.value = undefined })
  const card = (x: More, c: string) => <button class={`card ${x === m ? 'on' : ''}`} aria-pressed={x === m} onClick={() => choose(x, c)}><b>{x.name}</b><small>{x.about}</small></button>
  const hits = word ? CATS.flatMap(([c]) => BY[c].filter((x) => `${x.name} ${x.about} ${x.group} ${x.options?.[1].map((o) => o[1]).join(' ') ?? ''}`.toLowerCase().includes(word)).map((x) => card(x, c))) : [], ibs = word ? FAMILIES.flatMap((f) => f.ids).filter((x) => `ib ${ibName(x)}`.toLowerCase().includes(word)) : []
  return <Sheet title="New document"><input type="search" placeholder="Find a template" aria-label="Find a template" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
    {!word && <div class="chips">{[...CATS, ['ib', 'IB'], ['', 'Blank']].map(([c, n]) => <button class={c === cat ? 'on' : ''} aria-pressed={c === cat} onClick={() => { setCat(c); setId(''); if (!own) setName('') }}>{n}</button>)}</div>}
    <div class="pick">{word ? <>{hits}{ibs.map((x) => <button class={`card ${x === id ? 'on' : ''}`} onClick={() => ib(x)}><b>{ibName(x)}</b><small>IB</small></button>)}{!hits.length && !ibs.length && <p class="fine">Nothing matches that.</p>}</>
      : cat === 'ib' ? <><div class="chips">{[['ia', 'IA'], ['ee', 'Extended essay'], ['core', 'TOK and HL essay']].map(([k, n]) => <button class={k === kind ? 'on' : ''} aria-pressed={k === kind} onClick={() => { setKind(k); setId('') }}>{n}</button>)}</div>{FAMILIES.filter((f) => f.kind === kind).map((f) => <button class={`card ${f === fam ? 'on' : ''}`} aria-pressed={f === fam} onClick={() => ib(f.ids[0])}><b>{f.name}</b>{f.ids.length > 1 && <small>{f.ids.length} to choose from</small>}</button>)}</>
        : cat ? [...new Set(BY[cat as Cat].map((x) => x.group))].map((g) => <><h3>{g}</h3>{BY[cat as Cat].filter((x) => x.group === g).map((x) => card(x, cat))}</>) : <p class="fine">A plain page with a title and one heading.</p>}</div>
    <div class="foot">{m?.options && <label class="lab">{m.options[0]}<select value={opt} onChange={(e) => setOpt(e.currentTarget.value)}>{m.options[1].map(([o, n]) => <option value={o}>{n}</option>)}</select></label>}
      {fam && fam.ids.length > 1 && <label class="lab">Which one<select value={id} onChange={(e) => ib(e.currentTarget.value)}>{fam.ids.map((x) => <option value={x}>{findTemplate(x)!.subject}</option>)}</select></label>}
      {t && <label class="lab">Look<select value={look} onChange={(e) => setLook(e.currentTarget.value as Look)}>{LOOKS.map(([k, n, d]) => <option value={k}>{n}: {d}</option>)}</select></label>}
      <label class="lab">Name<input value={name} placeholder="Untitled" onInput={(e) => { setName(e.currentTarget.value); setOwn(!!e.currentTarget.value) }} /></label><button class="main" disabled={!!cat && !m && !t} onClick={() => void make()}>Create</button></div></Sheet>
}

// ---------- writing ----------
let pages: PdfView | undefined, url = ''
const at = signal<[number, number]>([0, 0])
const KEYS: [string, string, string][] = [['\\', '\\', 'Backslash'], ['{ }', '{|}', 'Braces'], ['$', '$|$', 'Maths'], ['^', '^{|}', 'Power'], ['_', '_{|}', 'Subscript'], ['a/b', '\\frac{|}{}', 'Fraction'], ['√', '\\sqrt{|}', 'Square root'], ['B', '\\textbf{|}', 'Bold'], ['I', '\\textit{|}', 'Italic'], ['[ ]', '[|]', 'Square brackets'], ['&', '&', 'And'], ['%', '%', 'Comment'], ['\\\\', '\\\\\n', 'New line']]
function Write() {
  const el = useRef<HTMLDivElement>(null), d = doc.value!, a = S.active.value
  useEffect(() => mount(el.current!), [d.id]); useEffect(() => { show(a) }, [a])
  return <section class="write">{a !== d.root && <button class="strip" onClick={() => { S.active.value = d.root }}>{a}<span>Back to the main file</span></button>}<div class="ed" ref={el} /><Status />
    <div class="keys" role="toolbar" aria-label="LaTeX keys"><button class="ins" onPointerDown={hold} onClick={() => { sheet.value = 'insert' }}><Icon n="plus" />Insert</button>
      <button aria-label="Undo" onPointerDown={hold} onClick={() => { if (ed) { undo(ed); ed.focus() } }}>↶</button><button aria-label="Redo" onPointerDown={hold} onClick={() => { if (ed) { redo(ed); ed.focus() } }}>↷</button>
      {KEYS.map(([s, p, n]) => <button aria-label={n} class={`k-${s}`} onPointerDown={hold} onClick={() => type(p)}>{s}</button>)}</div></section>
}
function Status() {
  const p = S.problems.value.find((x) => x.severity === 'error'), l = S.limit(), over = l.most && l.now > l.most, s = S.stage.value
  if (s !== 'ready') return <Ready />
  if (S.held.value) return <div class="strip bad">The app closed while building this, probably from too little memory.<button onClick={() => { S.held.value = ''; S.build() }}>Try again</button></div>
  if (p && !S.busy.value) return <button class="strip bad" onClick={() => go(p.file, p.line)}>{p.file === S.active.value ? '' : `${p.file}, `}Line {p.line}: {p.message}</button>
  return <div class="strip" role="status">{S.stuck.value ? <button onClick={S.stop}>This is taking a while. Stop it</button> : S.busy.value ? 'Building…' : S.saved.value ? 'Saved on this phone' : 'Saving…'}<span class={over ? 'red' : ''}>{nice(l.now)}{l.most ? ` of ${nice(l.most)}` : ''} words</span></div>
}
function Page() {
  const el = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const v = pages = new PdfView(el.current!, 16, 9e6), e = el.current!
    v.onPage = (n, of) => { at.value = [n, of] }
    v.onPoint = (page, x, y) => { if (!S.sync) return; void unsync().then((m) => { const r = m && inverse(m, page, x, y), f = r?.file.replace(/^\/work\//, '').replace(/^\.\//, ''); if (r && f && f in files.value) go(f, r.line) }) }
    let pinch = 0, from = 1
    const gap = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
    const down = (t: TouchEvent) => { if (t.touches.length === 2) { pinch = gap(t.touches); from = v.scale } }, move = (t: TouchEvent) => {
      if (t.touches.length !== 2 || !pinch) return
      t.preventDefault()
      const b = e.getBoundingClientRect(), x = (t.touches[0].clientX + t.touches[1].clientX) / 2 - b.left, y = (t.touches[0].clientY + t.touches[1].clientY) / 2 - b.top, was = v.scale, X = e.scrollLeft + x, Y = e.scrollTop + y, fit = (e.clientWidth - 16) / Math.max(...v.pages.map((p) => p.w), 1), to = Math.min(fit * 5, from * gap(t.touches) / pinch)
      v.setZoom(to <= fit * 1.03 ? 'fit' : to); const k = v.scale / was; e.scrollLeft = X * k - x; e.scrollTop = Y * k - y
    }
    e.addEventListener('touchstart', down, { passive: true }); e.addEventListener('touchmove', move, { passive: false })
    const off = effect(() => { const p = S.pdf.value; if (!p) return; const old = url; url = URL.createObjectURL(new Blob([p as BlobPart], { type: 'application/pdf' })); void v.load(url).then(() => cover(doc.peek()?.id, p)).catch(() => {}).finally(() => { if (old) URL.revokeObjectURL(old) }) })
    return () => { off(); v.destroy(); pages = undefined; at.value = [0, 0] }
  }, [])
  const s = S.stage.value
  return <section class="paper"><div class="pdf" ref={el} tabIndex={0} aria-label="Finished page" />
    {!S.pdf.value && <div class="wait">{s !== 'ready' ? <Ready /> : <b>{S.busy.value ? 'Building the first page…' : S.problems.value.length ? 'There’s no page yet. Fix the problem shown under Write first.' : 'No page yet'}</b>}</div>}
    <div class="pbar"><span>{at.value[1] ? `Page ${at.value[0]} of ${at.value[1]}` : ''}{S.pdf.value && S.busy.value ? ' · updating' : S.pdf.value && !S.ok.value ? ' · needs fixing' : ''}</span><button class="main" disabled={!S.pdf.value} onClick={() => void share(`${fileName(doc.value!.name)}.pdf`, S.pdf.value!, 'application/pdf')}><Icon n="up" />Share PDF</button></div></section>
}
/** Where each line of the source ended up on the page. */
let syncOf: Uint8Array | undefined, syncMap: ReturnType<typeof parseSynctex> | undefined
async function unsync() {
  const z = S.sync
  if (!z) return
  if (z !== syncOf) { try { syncMap = parseSynctex(strFromU8(gunzipSync(z))) } catch { syncMap = undefined } syncOf = z }
  return syncMap
}
/** Turn to the page at the place being written. */
async function turn() {
  const line = ed?.state.doc.lineAt(ed.state.selection.main.head).number, f = S.active.value; S.view.value = 'page'; ed?.contentDOM.blur()
  const m = await unsync(), r = m && line && line > 1 ? forward(m, f, line, line) : undefined
  if (r) setTimeout(() => pages?.reveal(r, true, true), 60)
}
let covering = 0
function cover(id: string | undefined, p: Uint8Array) {
  clearTimeout(covering)
  if (id) covering = window.setTimeout(async () => {
    const task = pdfjs.getDocument({ data: p.slice(), enableXfa: false })
    try { const g = await (await task.promise).getPage(1), one = g.getViewport({ scale: 1 }), v = g.getViewport({ scale: 300 / one.width }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; await g.render({ canvas: c, viewport: v }).promise; const u = c.toDataURL('image/jpeg', 0.7); c.width = 0; await S.flush(); if (doc.value?.id === id) doc.value = { ...doc.value, cover: u }; await store.saveDetails(id, { cover: u }) } catch { /* no picture this time */ } finally { void task.destroy() }
  }, 2500)
}
function Work() {
  const d = doc.value!, v = S.view.value
  return <div class={`work on-${v}`}><header><a class="round" href="#" aria-label="All documents"><Icon n="home" s={22} /></a><div class="seg"><button class={v === 'write' ? 'on' : ''} aria-pressed={v === 'write'} onClick={() => { S.view.value = 'write' }}>Write</button><button class={v === 'page' ? 'on' : ''} aria-pressed={v === 'page'} onClick={() => void turn()}>Page</button></div><button class="round" aria-label="More" onClick={() => { sheet.value = 'more' }}>•••</button></header><Write key={d.id} /><Page key={`p${d.id}`} /></div>
}
function MoreSheet() {
  const d = doc.value!, add = useRef<HTMLInputElement>(null), heads = flatten(S.texts(), d.root).flatMap((l) => { const m = /\\(chapter|section|subsection|subsubsection)\*?(?:\[[^\]]*\])?\{(.*)\}/.exec(l.t); return m ? [{ ...l, n: ['chapter', 'section', 'subsection', 'subsubsection'].indexOf(m[1]), title: m[2].replace(/\\[A-Za-z]+\s*|[{}$]/g, '') }] : [] })
  const to = (f: string, l = 1) => { sheet.value = undefined; go(f, l) }
  return <Sheet title={d.name}>
    <Row n="search" t="Find and replace" ok={() => { sheet.value = undefined; find() }} /><Row n="share" t="Share the whole project" d="A .zip that opens in Overleaf or on a Mac" ok={() => share(`${fileName(d.name)}.zip`, zip(files.value), 'application/zip')} /><Row n="sync" t="Write with friends" d="Coming in a future update" ok={later('Writing together')} />
    {heads.length > 0 && <><h3>Headings</h3>{heads.map((h) => <button class="line" style={{ paddingLeft: `${Math.max(0, h.n - 1) * 16 + 4}px` }} onClick={() => to(h.file, h.line)}>{h.title || '…'}</button>)}</>}
    <h3>Files</h3>{Object.keys(files.value).sort().map((p) => <div class="line file">{S.isText(p) ? <button onClick={() => to(p)}>{p}{p === d.root && <small> main file</small>}</button> : <span>{p}</span>}{p !== d.root && <button class="round" aria-label={`Delete ${p}`} onClick={() => { if (confirm(`Delete ${p} from this document? This can’t be undone.`)) { if (S.active.value === p) S.active.value = d.root; S.change(p, undefined) } }}><Icon n="bin" /></button>}</div>)}
    <Row n="plus" t="Add a file" ok={() => add.current!.click()} /><input ref={add} type="file" hidden multiple onChange={(e) => { const l = [...e.currentTarget.files ?? []]; e.currentTarget.value = ''; void tried(async () => { for (const f of l) { if (f.name in files.value && !confirm(`Replace ${f.name}?`)) continue; S.change(f.name, S.isText(f.name) ? await f.text() : new Uint8Array(await f.arrayBuffer())) } }) }} /></Sheet>
}

// ---------- insert ----------
const PADS: [string, string[]][] = [['Common', ['\\frac{a}{b}', '\\sqrt{x}', 'x^{2}', 'x_{1}', '\\times', '\\pm', '\\approx', '\\neq', '\\leq', '\\geq', '\\infty', '\\rightarrow']], ['Calculus', ['\\int_{a}^{b}', '\\frac{dy}{dx}', '\\sum_{i=1}^{n}', '\\lim_{x \\to 0}', '\\partial', '\\nabla']], ['Greek', ['\\alpha', '\\beta', '\\gamma', '\\delta', '\\theta', '\\lambda', '\\mu', '\\pi', '\\rho', '\\sigma', '\\phi', '\\omega', '\\Delta', '\\Omega']], ['Shapes', ['\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}', '\\begin{cases} a & x > 0 \\\\ b & x \\leq 0 \\end{cases}', '\\vec{v}', '\\hat{x}', '\\bar{x}']]]
let katex: typeof import('katex').default | undefined
const drawn = (s: string, big = false) => katex ? { __html: katex.renderToString(s, { throwOnError: false, displayMode: big }) } : { __html: '' }
const useKatex = () => { const [, set] = useState(0); useEffect(() => { if (!katex) void import('katex').then((k) => { katex = k.default; set(1) }) }, []) }
function Equation() {
  const [s, set] = useState(''), box = useRef<HTMLTextAreaElement>(null); useKatex()
  const add = (x: string) => { const b = box.current!, a = b.selectionStart, n = s.slice(0, a) + x + ' ' + s.slice(b.selectionEnd); set(n); requestAnimationFrame(() => { b.focus(); b.selectionStart = b.selectionEnd = a + x.length + 1 }) }
  const put = (f: () => void) => { need('amsmath'); f(); sheet.value = undefined }
  return <Sheet title="Equation"><div class="show" dangerouslySetInnerHTML={drawn(s || '\\text{Your equation}', true)} /><textarea ref={box} rows={2} value={s} aria-label="Equation in LaTeX" placeholder="Type, or tap the pieces below" autocapitalize="off" autocorrect="off" spellcheck={false} onInput={(e) => set(e.currentTarget.value)} />
    <div class="two"><button class="main" disabled={!s.trim()} onClick={() => put(() => block(`\\begin{equation}\n  ${s.trim()}\n\\end{equation}`))}>On its own line</button><button class="plain" disabled={!s.trim()} onClick={() => put(() => type(`$${s.trim().replace(/\|/g, '\\vert ')}$`, false))}>In the sentence</button></div>
    {PADS.map(([n, l]) => <><h3>{n}</h3><div class="pad">{l.map((x) => <button aria-label={x} onPointerDown={hold} onClick={() => add(x)} dangerouslySetInnerHTML={drawn(x)} />)}</div></>)}</Sheet>
}
const plain = (s: string) => s.replace(/(?<!\\)([&%#_])/g, '\\$1')
function Picture() {
  const [f, set] = useState<File>(), [cap, setCap] = useState(''), [src, setSrc] = useState(''), [w, setW] = useState('0.8')
  const add = () => tried(async () => { const [d, x] = await shrink(f!); let n = 1; while (Object.keys(files.value).some((p) => p.startsWith(`figures/photo-${n}.`))) n++; const p = `figures/photo-${n}.${x}`; S.change(p, d); need('graphicx'); block(`\\begin{figure}[htbp]\n  \\centering\n  \\includegraphics[width=${w}\\linewidth]{${p}}\n${cap.trim() ? `  \\caption{${plain(cap.trim())}}\n` : ''}  \\label{fig:photo-${n}}\n\\end{figure}`); sheet.value = undefined })
  return <Sheet title="Picture"><label class="plain file">{src ? <img src={src} alt="Your picture" /> : <><Icon n="figure" />Choose or take a photo</>}<input type="file" accept="image/*" hidden onChange={(e) => { const x = e.currentTarget.files?.[0]; if (x) { set(x); if (src) URL.revokeObjectURL(src); setSrc(URL.createObjectURL(x)) } }} /></label>
    <label class="lab">Caption<input value={cap} onInput={(e) => setCap(e.currentTarget.value)} /></label><label class="lab">Width<select value={w} onChange={(e) => setW(e.currentTarget.value)}><option value="0.5">Half the page</option><option value="0.8">Most of the page</option><option value="1">Full width</option></select></label><button class="main" disabled={!f} onClick={() => void add()}>Add picture</button></Sheet>
}
function Table() {
  const [r, setR] = useState(3), [c, setC] = useState(3), [cap, setCap] = useState(''), [v, setV] = useState<Record<string, string>>({}), N = (n: number) => Array.from({ length: n }, (_, i) => i)
  const add = () => { need('booktabs'); const row = (i: number) => '    ' + N(c).map((j) => plain(v[`${i},${j}`] ?? '')).join(' & ') + ' \\\\'; block(`\\begin{table}[htbp]\n  \\centering\n${cap.trim() ? `  \\caption{${plain(cap.trim())}}\n` : ''}  \\begin{tabular}{${'l' + 'c'.repeat(c - 1)}}\n    \\toprule\n${row(0)}\n    \\midrule\n${N(r - 1).map((i) => row(i + 1)).join('\n')}\n    \\bottomrule\n  \\end{tabular}\n\\end{table}`); sheet.value = undefined }
  const Step = ({ n, t, set, max }: { n: number; t: string; set: (n: number) => void; max: number }) => <span class="step"><button aria-label={`Fewer ${t}`} disabled={n < 2 || (t === 'rows' && n < 3)} onClick={() => set(n - 1)}>−</button>{n} {t}<button aria-label={`More ${t}`} disabled={n >= max} onClick={() => set(n + 1)}>+</button></span>
  return <Sheet title="Table"><div class="two"><Step n={r} t="rows" set={setR} max={40} /><Step n={c} t="columns" set={setC} max={10} /></div><div class="grid" style={{ gridTemplateColumns: `repeat(${c}, minmax(84px, 1fr))` }}>{N(r).flatMap((i) => N(c).map((j) => <input class={i ? '' : 'th'} aria-label={`Row ${i + 1}, column ${j + 1}`} placeholder={i ? '' : 'Heading'} value={v[`${i},${j}`] ?? ''} onInput={(e) => setV({ ...v, [`${i},${j}`]: e.currentTarget.value })} />))}</div><label class="lab">Caption<input value={cap} onInput={(e) => setCap(e.currentTarget.value)} /></label><button class="main" onClick={add}>Add table</button></Sheet>
}
function Cite() {
  const l = sources(), [n, setN] = useState(!l.length), [f, set] = useState<Record<string, string>>({ kind: 'book' })
  const cite = (k: string) => { type(` \\${has('biblatex') ? 'autocite' : has('natbib') ? 'citep' : 'cite'}{${k}}`, false); sheet.value = undefined }
  const add = () => {
    const clean = (s = '') => plain(s.trim().replace(/[{}\\]/g, '')), base = `${clean(f.author).split(/[ ,]/)[0].toLowerCase().replace(/[^a-z]/g, '') || 'source'}${clean(f.year)}`, have = new Set(l.map((x) => x.key)); let k = base
    for (let i = 98; have.has(k); i++) k = base + String.fromCharCode(i)
    const bib = Object.keys(files.value).find((p) => /\.bib$/.test(p)) ?? 'references.bib', web = f.kind === 'online'
    const row = (a: string, b?: string) => (b?.trim() ? `  ${a} = {${a === 'url' ? b.trim().replace(/[{}\\\s]/g, '') : clean(b)}},\n` : '')
    if (!Object.keys(files.value).some((p) => /\.bib$/.test(p)) && !has('biblatex')) { need('biblatex', '\\usepackage[backend=biber, style=numeric]{biblatex}\n\\addbibresource{references.bib}'); top((s) => s.replace(/\n?\\end\{document\}/, () => '\n\\printbibliography\n\\end{document}')) }
    S.change(bib, `${String(files.value[bib] ?? '').trimEnd()}\n\n@${web && !has('biblatex') ? 'misc' : f.kind}{${k},\n${row('author', f.author)}${row('title', f.title)}${row(f.kind === 'article' ? 'journal' : 'publisher', web ? '' : f.where)}${row('year', f.year)}${row('url', web ? f.where : '')}${web && has('biblatex') ? `  urldate = {${new Date().toISOString().slice(0, 10)}},\n` : ''}}\n`.trimStart())
    cite(k)
  }
  const In = ({ k, t, p }: { k: string; t: string; p?: string }) => <label class="lab">{t}<input value={f[k] ?? ''} placeholder={p} onInput={(e) => set({ ...f, [k]: e.currentTarget.value })} /></label>
  return <Sheet title="Citation">{!n ? <>{l.map((s) => <button class="line" onClick={() => cite(s.key)}>{s.title || s.key}<small>{[s.author, s.year].filter(Boolean).join(', ')}</small></button>)}<Row n="plus" t="Add a new source" ok={() => setN(true)} /></> : <><label class="lab">Kind<select value={f.kind} onChange={(e) => set({ ...f, kind: e.currentTarget.value })}><option value="book">Book</option><option value="article">Journal article</option><option value="online">Website</option></select></label>{In({ k: 'author', t: 'Author', p: 'Smith, Ann and Jones, Bo' })}{In({ k: 'title', t: 'Title' })}{In({ k: 'where', t: f.kind === 'article' ? 'Journal' : f.kind === 'online' ? 'Web address' : 'Publisher' })}{In({ k: 'year', t: 'Year' })}<button class="main" disabled={!f.title?.trim()} onClick={add}>Add and cite</button></>}</Sheet>
}
function Insert() {
  const then = (f: () => void) => () => { f(); sheet.value = undefined }, labels = [...new Set(Object.values(S.texts()).flatMap((v) => [...v.matchAll(/\\label\{([^}]+)\}/g)].map((m) => m[1])))]
  return <Sheet title="Insert"><Row n="eq" t="Equation" ok={() => { sheet.value = 'equation' }} /><Row n="figure" t="Picture" ok={() => { sheet.value = 'picture' }} /><Row n="table" t="Table" ok={() => { sheet.value = 'table' }} /><Row n="cite" t="Citation" ok={() => { sheet.value = 'cite' }} />
    <Row n="outline" t="Heading" ok={then(() => block('\\section{New heading}'))} /><Row n="outline" t="Smaller heading" ok={then(() => block('\\subsection{New heading}'))} /><Row n="ul" t="Bullet list" ok={then(() => block('\\begin{itemize}\n  \\item First point\n  \\item Second point\n\\end{itemize}'))} /><Row n="ol" t="Numbered list" ok={then(() => block('\\begin{enumerate}\n  \\item First point\n  \\item Second point\n\\end{enumerate}'))} /><Row n="foot" t="Footnote" ok={then(() => type('\\footnote{|}'))} />
    {labels.length > 0 && <><h3>Refer to</h3>{labels.map((k) => <button class="line" onClick={then(() => type(`~\\ref{${k}}`, false))}>{k}</button>)}</>}</Sheet>
}
const SHEETS: Record<string, () => ComponentChildren> = { new: () => <New />, doc: () => <DocSheet />, more: () => <MoreSheet />, insert: () => <Insert />, equation: () => <Equation />, picture: () => <Picture />, table: () => <Table />, cite: () => <Cite /> }
function App() {
  void cursor
  return <>{!here.value ? <Install /> : doc.value ? <Work /> : <Home />}{sheet.value && <div key={sheet.value}>{SHEETS[sheet.value]?.()}</div>}{S.toast.value && <div class="toast" role="alert">{S.toast.value}</div>}</>
}

// The keyboard covers the bottom of the page on an iPhone, so the layout has to be told how much is left.
const vv = window.visualViewport, css = document.documentElement
const fit = () => {
  // A page opened out of sight can be told it has no height at all. The stylesheet's own height does until it's shown.
  const h = vv?.height || innerHeight
  if (h > 100 && (!vv || vv.scale < 1.05)) { css.style.setProperty('--h', `${h}px`); css.style.setProperty('--kb', `${Math.max(0, innerHeight - h - (vv?.offsetTop ?? 0))}px`) }
  css.classList.toggle('typing', h < screen.height * 0.72 && matchMedia('(pointer: coarse)').matches && innerHeight - h > 100); scrollTo(0, 0)
}
vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit); addEventListener('resize', fit); addEventListener('pageshow', fit); document.addEventListener('visibilitychange', fit); fit()
const route = () => { const m = /^#\/d\/(\w+)/.exec(location.hash); sheet.value = undefined; if (!here.value) return; if (m) { if (doc.value?.id !== m[1]) void tried(() => S.open(m[1])) } else void S.close().then(load) }
addEventListener('hashchange', route)
render(<App />, document.getElementById('app')!)
document.getElementById('boot')?.remove()
if (here.value) { S.begin(); route() }
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then((r) => {
    const ready = () => { if (r.waiting && navigator.serviceWorker.controller) update.value = r.waiting }
    ready(); r.addEventListener('updatefound', () => r.installing?.addEventListener('statechange', ready))
    document.addEventListener('visibilitychange', () => { if (!document.hidden) void r.update().catch(() => {}) })
  }).catch(() => {})
  let had = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) void S.flush().then(() => location.reload()); had = true })
}
