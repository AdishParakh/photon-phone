import { autocompletion, closeBrackets, closeBracketsKeymap, snippetCompletion as snip, type CompletionContext } from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language'
import { stex } from '@codemirror/legacy-modes/mode/stex'
import { openSearchPanel, search } from '@codemirror/search'
import { EditorState } from '@codemirror/state'
import { drawSelection, EditorView, keymap, lineNumbers } from '@codemirror/view'
import { tags as t } from '@lezer/highlight'
import { signal } from '@preact/signals'
import { active, change, doc, files, texts, view } from './state'

export let ed: EditorView | undefined
export const cursor = signal(0)
const colours = HighlightStyle.define([
  { tag: [t.tagName, t.keyword], color: 'var(--accent)' }, { tag: t.comment, color: 'var(--soft)', fontStyle: 'italic' }, { tag: [t.atom, t.string], color: 'var(--name)' }, { tag: [t.number, t.special(t.variableName)], color: 'var(--maths)' }, { tag: t.bracket, color: 'var(--soft)' },
])
const ENVS: [string, string][] = [['equation', '\n  ${}\n'], ['align', '\n  ${a} &= ${b}\n'], ['itemize', '\n  \\item ${}\n'], ['enumerate', '\n  \\item ${}\n'], ['figure', '[htbp]\n  \\centering\n  ${}\n  \\caption{${Caption}}\n'], ['table', '[htbp]\n  \\centering\n  \\caption{${Caption}}\n  ${}\n'], ['tabular', '{${lcc}}\n  ${}\n'], ['center', '\n  ${}\n'], ['quote', '\n  ${}\n'], ['abstract', '\n  ${}\n'], ['cases', '\n  ${}\n'], ['pmatrix', '\n  ${}\n']]
const ONE = 'section subsection subsubsection textbf textit emph underline label ref eqref cite autocite parencite textcite footnote caption includegraphics input usepackage sqrt text mathrm mathbf mathbb vec hat bar begin url'.split(' ')
const NONE = 'item centering newpage tableofcontents alpha beta gamma delta epsilon theta lambda mu nu pi rho sigma tau phi chi psi omega Delta Gamma Sigma Omega times cdot pm leq geq neq approx infty partial nabla rightarrow Rightarrow in quad ldots left right'.split(' ')
const COMMANDS = [...ONE.map((n) => snip(`\\${n}{\${}}`, { label: `\\${n}` })), ...NONE.map((n) => ({ label: `\\${n}`, apply: `\\${n} ` })), snip('\\frac{${}}{${}}', { label: '\\frac' }), snip('\\sum_{${i=1}}^{${n}}', { label: '\\sum' }), snip('\\int_{${a}}^{${b}}', { label: '\\int' }), snip('\\SI{${5}}{${\\metre}}', { label: '\\SI' })]
const keysOf = (re: RegExp) => [...new Set(Object.values(texts()).flatMap((v) => [...v.matchAll(re)].map((m) => m[1])))]
export const sources = () => Object.entries(texts()).filter(([p]) => /\.bib$/.test(p)).flatMap(([, v]) => [...v.matchAll(/@(\w+)\s*\{\s*([^,\s}]+)\s*,([\s\S]*?)(?=\n\s*@|$(?![\s\S]))/g)].filter((m) => !/^(comment|string|preamble)$/i.test(m[1])).map((m) => { const f = (k: string) => new RegExp(`\\b${k}\\s*=\\s*[{"]+([^}"]*)`, 'i').exec(m[3])?.[1] ?? ''; return { key: m[2], author: f('author'), title: f('title'), year: f('year') || f('date').slice(0, 4) } }))
function complete(c: CompletionContext) {
  let m = c.matchBefore(/\\(?:eq|c|C|auto|page)?ref\{[^}]*/)
  if (m) return { from: m.from + m.text.lastIndexOf('{') + 1, options: keysOf(/\\label\{([^}]+)\}/g).map((label) => ({ label })) }
  m = c.matchBefore(/\\[A-Za-z]*cite[A-Za-z]*(\[[^\]]*\])*\{[^}]*/)
  if (m) return { from: m.from + Math.max(m.text.lastIndexOf('{'), m.text.lastIndexOf(',')) + 1, options: sources().map((s) => ({ label: s.key, detail: s.title.slice(0, 30) })) }
  m = c.matchBefore(/\\begin\{[a-z*]*/)
  if (m) return { from: m.from, options: ENVS.map(([n, b]) => snip(`\\begin{${n}}${b}\\end{${n}}`, { label: `\\begin{${n}`, displayLabel: n })), validFor: /^\\begin\{[a-z*]*$/ }
  m = c.matchBefore(/\\[A-Za-z]+/)
  return m ? { from: m.from, options: COMMANDS, validFor: /^\\[A-Za-z]*$/ } : null
}
const state = (text: string, path: string) => EditorState.create({ doc: text, extensions: [
  lineNumbers(), history(), drawSelection(), EditorView.lineWrapping, closeBrackets(), search({ top: true }), autocompletion({ override: [complete], icons: false, maxRenderedOptions: 30 }),
  /\.(tex|sty|cls|bib|ltx|tikz)$/i.test(path) ? [StreamLanguage.define(stex), syntaxHighlighting(colours)] : [], keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap]),
  EditorView.contentAttributes.of({ autocapitalize: 'off', autocorrect: 'off', spellcheck: 'true', 'aria-label': 'LaTeX' }),
  EditorView.updateListener.of((u) => { if (u.docChanged) change(path, u.state.doc.toString()); if (u.docChanged || u.selectionSet) cursor.value++ }),
] })
const kept = new Map<string, EditorState>()
let shown = ''
export function mount(el: HTMLElement) { kept.clear(); shown = ''; ed = new EditorView({ parent: el }); show(active.value); return () => { ed?.destroy(); ed = undefined } }
/** Put a file in the editor, with its own undo history. */
export function show(path: string) {
  if (!ed || path === shown) return
  if (shown) kept.set(shown, ed.state)
  shown = path
  const text = String(files.value[path] ?? ''), old = kept.get(path)
  ed.setState(old && old.doc.toString() === text ? old : state(text, path))
}
export function go(path: string, line = 1) {
  if (typeof files.value[path] !== 'string') return
  active.value = path; view.value = 'write'; show(path)
  requestAnimationFrame(() => { if (!ed) return; const l = ed.state.doc.line(Math.min(Math.max(1, line), ed.state.doc.lines)); ed.dispatch({ selection: { anchor: l.from }, effects: EditorView.scrollIntoView(l.from, { y: 'center' }) }) })
}
export const find = () => { view.value = 'write'; requestAnimationFrame(() => ed && openSearchPanel(ed)) }

/** Put text in at the cursor. A | marks where the cursor ends up, and anything selected goes there. */
export function type(s: string, focus = true) {
  if (!ed) return
  const { from, to } = ed.state.selection.main, sel = ed.state.sliceDoc(from, to), i = s.indexOf('|'), out = i < 0 ? s : s.slice(0, i) + sel + s.slice(i + 1)
  ed.dispatch({ changes: { from, to, insert: out }, selection: { anchor: from + (i < 0 ? out.length : i + sel.length) }, scrollIntoView: true, userEvent: 'input' })
  if (focus) ed.focus()
}
/** Add a piece of its own after the paragraph or environment the cursor is in, and always inside the text. */
export function block(text: string) {
  if (!ed) return
  const d = ed.state.doc, L = d.toString().split('\n'), open = L.findIndex((l) => /^[^%]*\\begin\{document\}/.test(l))
  let shut = L.findIndex((l) => /^[^%]*\\(end\{document\}|printbibliography|bibliography\{|bibliographystyle|begin\{thebibliography\})/.test(l)), at = d.lineAt(ed.state.selection.main.head).number - 1
  if (shut < 0) shut = L.length
  if (at <= open || at >= shut) at = Math.max(open, shut - 1)
  else {
    let depth = 0, i = open + 1, last = at
    for (; i < shut; i++) { for (const m of L[i].replace(/(^|[^\\])%.*/, '$1').matchAll(/\\(begin|end)\{/g)) depth += m[1] === 'begin' ? 1 : -1; if (i >= at && depth <= 0 && (!L[i + 1]?.trim() || i + 1 >= shut)) { last = i; break } }
    at = Math.min(last, shut - 1)
  }
  const pos = d.line(at + 1).to, put = `${L[at]?.trim() ? '\n\n' : ''}${text}\n`
  ed.dispatch({ changes: { from: pos, insert: put }, selection: { anchor: pos + put.length - 1 }, effects: EditorView.scrollIntoView(pos + put.length - 1, { y: 'center' }), userEvent: 'input' })
}
/** Change the main file, whether or not it's the one on screen. */
export function top(f: (s: string) => string) {
  const r = doc.value!.root, was = String(files.value[r]), now = f(was)
  if (now === was) return
  if (shown !== r || !ed) return change(r, now)
  let a = 0, b = 0
  while (a < was.length && was[a] === now[a]) a++
  while (b < was.length - a && b < now.length - a && was[was.length - 1 - b] === now[now.length - 1 - b]) b++
  ed.dispatch({ changes: { from: a, to: was.length - b, insert: now.slice(a, now.length - b) } })
}
export const has = (pkg: string) => Object.entries(texts()).some(([p, v]) => /\.(tex|sty|cls)$/.test(p) && new RegExp(`^[^%\\n]*\\\\(usepackage|RequirePackage)(\\[[^\\]]*\\])?\\{([^}]*,)?\\s*${pkg}\\s*(,[^}]*)?\\}`, 'm').test(v))
export function need(pkg: string, line = `\\usepackage{${pkg}}`) {
  if (has(pkg)) return
  top((s) => {
    const L = s.split('\n'), end = L.findIndex((l) => /^[^%]*\\begin\{document\}/.test(l)), late = L.findIndex((l, i) => i < end && /^[^%]*\\usepackage.*\{(hyperref|cleveref)\}/.test(l)), last = L.findLastIndex((l, i) => i < end && /^[^%]*\\(usepackage|documentclass)/.test(l) && (l.match(/\{/g)?.length === l.match(/\}/g)?.length))
    L.splice(late >= 0 ? late : last >= 0 ? last + 1 : Math.max(0, end), 0, line)
    return L.join('\n')
  })
}
