import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap, redo, undo } from '@codemirror/commands'
import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language'
import { stex } from '@codemirror/legacy-modes/mode/stex'
import { EditorState } from '@codemirror/state'
import { drawSelection, EditorView, keymap, lineNumbers } from '@codemirror/view'
import { tags as t } from '@lezer/highlight'
import { signal } from '@preact/signals'
import { render } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { parseLog, type Diagnostic } from '../../server/texlog'
import { PdfView } from '../../web/src/pdf'
import type { Built, Files } from './engine'
import { SAMPLES } from './samples'
import TexWorker from './tex.worker?worker'
import './style.css'

// ---------- a note of what was going on, so that if the phone closes the page for using too much memory, the next visit can say so ----------
const NOTE = 'photon-doing'
const doing = (s: string) => { try { if (s) localStorage.setItem(NOTE, s); else localStorage.removeItem(NOTE) } catch { /* private browsing */ } }
const crashed = signal((() => { try { return localStorage.getItem(NOTE) ?? '' } catch { return '' } })())
const report = (r: object) => { if (__REPORT__) void fetch(`${import.meta.env.BASE_URL}report`, { method: 'POST', body: JSON.stringify(r) }).catch(() => {}) }

const files = signal<Files>({ ...SAMPLES[0].files }), sample = signal(SAMPLES[0].id)
const got = signal(0), stage = signal<'fetching' | 'starting' | 'ready' | 'broke'>('fetching'), why = signal('')
const busy = signal(false), last = signal<{ ms: number; first: number; ok: boolean; steps: string[] } | undefined>(), problems = signal<Diagnostic[]>([]), at = signal<[number, number]>([0, 0])
let view: PdfView | undefined, editor: EditorView | undefined, id = 0, first = 0, shown = '', timer = 0, worker: Worker

function begin() {
  worker?.terminate()
  worker = new TexWorker()
  stage.value = 'fetching'; why.value = ''; got.value = 0
  doing('downloading LaTeX')
  worker.onerror = (e) => { stage.value = 'broke'; why.value = e.message || 'LaTeX stopped unexpectedly.'; doing('') }
  worker.onmessage = async ({ data: d }) => {
    if (d.type === 'got') { got.value = d.got / d.total; if (d.got >= d.total && stage.value === 'fetching') { stage.value = 'starting'; doing('starting LaTeX') } }
    else if (d.type === 'ready') { stage.value = 'ready'; report({ ready: true, agent: navigator.userAgent }) }
    else if (d.type === 'broke') { stage.value = 'broke'; why.value = d.why; busy.value = false; doing(''); report({ broke: d.why, agent: navigator.userAgent }) }
    else if (d.type === 'probe') report({ ...d, agent: navigator.userAgent.slice(0, 60) })
    else if (d.type === 'built') await built(d)
  }
  build()
}
async function built(b: Built & { id: number }) {
  if (b.id !== id) return
  if (!first) first = b.ms
  if (b.settled) {
    busy.value = false; doing(''); crashed.value = ''
    problems.value = parseLog(b.log, (p) => { const n = p.replace(/^\.\//, ''); return n in files.value ? n : undefined }, 'main.tex').filter((x) => x.severity === 'error')
    last.value = { ms: b.ms, first, ok: b.ok, steps: b.steps }
    if (__REPORT__) worker.postMessage({ type: 'probe' })
    report({ sample: sample.value, ok: b.ok, first, ms: b.ms, steps: b.steps, screen: [innerWidth, innerHeight, devicePixelRatio] })
  }
  if (b.pdf && view) {
    if (shown) URL.revokeObjectURL(shown)
    shown = URL.createObjectURL(new Blob([b.pdf as BlobPart], { type: 'application/pdf' }))
    await view.load(shown).catch(() => false)
  }
}
function build() {
  first = 0; busy.value = true
  if (stage.value === 'ready') doing(`building “${SAMPLES.find((s) => s.id === sample.value)!.name}”`)
  worker.postMessage({ type: 'build', id: ++id, files: files.value, root: 'main.tex', project: sample.value })
}
const edited = (text: string) => { files.value = { ...files.value, 'main.tex': text }; clearTimeout(timer); timer = window.setTimeout(build, 350) }

// ---------- editor ----------
const colours = HighlightStyle.define([
  { tag: [t.tagName, t.keyword], color: 'var(--accent)' }, { tag: t.comment, color: 'var(--soft)', fontStyle: 'italic' }, { tag: [t.atom, t.string], color: 'var(--name)' }, { tag: [t.number, t.special(t.variableName)], color: 'var(--maths)' }, { tag: t.bracket, color: 'var(--soft)' },
])
const state = (doc: string) => EditorState.create({ doc, extensions: [
  lineNumbers(), history(), drawSelection(), EditorView.lineWrapping, closeBrackets(), StreamLanguage.define(stex), syntaxHighlighting(colours), keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap]),
  EditorView.contentAttributes.of({ autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'LaTeX' }),
  EditorView.updateListener.of((u) => { if (u.docChanged) edited(u.state.doc.toString()) }),
] })
function Editor() {
  const el = useRef<HTMLDivElement>(null)
  useEffect(() => { editor = new EditorView({ parent: el.current!, state: state(files.value['main.tex'] as string) }); return () => editor?.destroy() }, [])
  return <div class="ed" ref={el} />
}
/** Put text in at the cursor. A | marks where the cursor ends up, and anything selected goes there. */
function type(s: string) {
  if (!editor) return
  const { from, to } = editor.state.selection.main, sel = editor.state.sliceDoc(from, to), i = s.indexOf('|'), out = i < 0 ? s : s.slice(0, i) + sel + s.slice(i + 1)
  editor.dispatch({ changes: { from, to, insert: out }, selection: { anchor: from + (i < 0 ? out.length : i + sel.length) }, scrollIntoView: true, userEvent: 'input' })
  editor.focus()
}
const KEYS: [show: string, put: string, name: string][] = [['\\', '\\', 'Backslash'], ['{ }', '{|}', 'Braces'], ['$', '$|$', 'Maths'], ['^', '^{|}', 'Power'], ['_', '_{|}', 'Subscript'], ['a/b', '\\frac{|}{}', 'Fraction'], ['√', '\\sqrt{|}', 'Square root'], ['[ ]', '[|]', 'Square brackets'], ['&', '&', 'And'], ['%', '%', 'Comment'], ['\\\\', '\\\\\n', 'New line']]
function Keys() {
  // Pressing a key mustn't take the cursor out of the text, or the phone's keyboard would close.
  const hold = (e: Event) => e.preventDefault()
  return <div class="keys" role="toolbar" aria-label="LaTeX keys">
    <button aria-label="Undo" onPointerDown={hold} onClick={() => { undo(editor!); editor!.focus() }}>↶</button><button aria-label="Redo" onPointerDown={hold} onClick={() => { redo(editor!); editor!.focus() }}>↷</button>
    {KEYS.map(([s, p, n]) => <button aria-label={n} onPointerDown={hold} onClick={() => type(p)}>{s}</button>)}
  </div>
}

function Page() {
  const el = useRef<HTMLDivElement>(null)
  useEffect(() => { view = new PdfView(el.current!); view.onPage = (n, of) => { at.value = [n, of] }; return () => view?.destroy() }, [])
  const s = stage.value, mb = ['busytex.js', 'busytex.wasm', 'latex.pack'].reduce((a, n) => a + __TEX__.sizes[n], 0) / 1048576
  return <div class="paper"><div class="pdf" ref={el} tabIndex={0} aria-label="Finished page" />
    {!last.value && <div class="wait" role="status">
      {s === 'broke' ? <><b>LaTeX didn’t start</b><p>{why.value}</p><button class="main" onClick={begin}>Try again</button></>
        : s === 'ready' ? <b>Building the first page…</b> : <><b>{s === 'starting' ? 'Starting LaTeX…' : 'Getting LaTeX ready'}</b><progress max={1} value={got.value} /><p>{s === 'starting' ? 'Nearly there.' : `${Math.round(got.value * mb)} of ${Math.round(mb)} MB. Keep this page open.`}</p></>}
    </div>}
    {at.value[1] > 1 && <span class="count">{at.value[0]} of {at.value[1]}</span>}
  </div>
}
const secs = (ms: number) => (ms < 950 ? `${(ms / 1000).toFixed(2)} s` : `${(ms / 1000).toFixed(1)} s`)
function App() {
  const l = last.value, p = problems.value[0]
  const pick = (v: string) => { const s = SAMPLES.find((x) => x.id === v)!; sample.value = v; files.value = { ...s.files }; clearTimeout(timer); editor?.setState(state(s.files['main.tex'] as string)); build() }
  return <>
    <header><img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" /><select aria-label="Document" value={sample.value} onChange={(e) => pick(e.currentTarget.value)}>{SAMPLES.map((s) => <option value={s.id}>{s.name}</option>)}</select>
      <span class={`time ${l && !l.ok ? 'bad' : ''}`} role="status">{busy.value && l ? 'Building…' : l ? (l.ok ? secs(l.ms) : 'Needs fixing') : ''}</span><a href="https://github.com/AdishParakh/photon-phone">Code</a></header>
    {crashed.value && <p class="note">Last time, the page closed while {crashed.value}. If that keeps happening, this phone has run out of memory. <button onClick={() => { crashed.value = '' }}>OK</button></p>}
    <Editor /><Keys />
    {p && !busy.value && <button class="note bad" onClick={() => { if (editor && p.line <= editor.state.doc.lines) { editor.dispatch({ selection: { anchor: editor.state.doc.line(p.line).from }, scrollIntoView: true }); editor.focus() } }}>Line {p.line}: {p.message}</button>}
    <Page />
  </>
}

// The keyboard covers the bottom of the page on an iPhone, so the layout has to be told how much is left.
const vv = window.visualViewport
const fit = () => {
  // A page opened out of sight can be told it has no height at all. The stylesheet's own height does until it's shown.
  const h = vv?.height || innerHeight
  if (h > 100) document.documentElement.style.setProperty('--h', `${h}px`); else document.documentElement.style.removeProperty('--h')
  document.documentElement.classList.toggle('typing', !!vv && vv.height < screen.height * 0.72 && matchMedia('(pointer: coarse)').matches); scrollTo(0, 0) }
vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit); addEventListener('resize', fit); addEventListener('pageshow', fit); document.addEventListener('visibilitychange', fit); fit()
render(<App />, document.getElementById('app')!)
document.getElementById('boot')?.remove()
begin()
