// Reads LaTeX the way a person would: as words. Used for copying, reading aloud and checking.

/** The braces starting at or after `at`: what's inside, and where they end. */
export function group(s: string, at: number): [string, number] | undefined {
  while (/\s/.test(s[at] ?? '')) at++
  if (s[at] !== '{') return
  for (let i = at, n = 0; i < s.length; i++) {
    if (s[i] === '\\') { i++; continue }
    if (s[i] === '{') n++
    else if (s[i] === '}' && --n === 0) return [s.slice(at + 1, i), i + 1]
  }
}
/** Remove comments but keep every line where it was. */
export const uncomment = (s: string) => s.split('\n').map((l) => l.replace(/(^|[^\\])((?:\\\\)*)%.*$/, '$1$2')).join('\n')

const SKIP = /^(figure|table|wrapfigure|equation|align|gather|multline|eqnarray|displaymath|math|tikzpicture|circuitikz|axis|tabular|tabularx|longtable|lstlisting|verbatim|minted|thebibliography|algorithm|comment|titlepage)\*?$/
const DROP = /^(label|cite[a-z]*|parencite|textcite|autocite|footcite|supercite|fullcite|nocite|ref|eqref|cref|Cref|autoref|pageref|footnote|footnotetext|marginpar|includegraphics|input|include|vspace|hspace|setlength|addtolength|setcounter|addtocounter|bibliography|bibliographystyle|addbibresource|usepackage|documentclass|pagestyle|thispagestyle|pagenumbering|geometry|hypersetup|color|definecolor|hint|todo|newcommand|renewcommand|title|author|date|phantomsection|addcontentsline|markboth|enlargethispage|linespread|selectlanguage|captionsetup|rule|index|setstretch|fontsize|hyphenation|graphicspath|pagecolor|stepcounter|refstepcounter|value|arabic|allowdisplaybreaks|counterwithin|numberwithin)$/
const BREAK = /^(part|chapter|section|subsection|subsubsection|paragraph|subparagraph)$/
const WORDS: Record<string, string> = { ldots: '…', dots: '…', textellipsis: '…', textdegree: '°', pounds: '£', texteuro: '€', euro: '€', S: '§', copyright: '©', textcopyright: '©', texttrademark: '™', textregistered: '®', textbackslash: '\\', textasciitilde: '~', textasciicircum: '^', textbullet: '•', textless: '<', textgreater: '>', textbar: '|', textemdash: '—', textendash: '–', ss: 'ß', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', o: 'ø', O: 'Ø', aa: 'å', AA: 'Å', l: 'ł', L: 'Ł', i: 'ı', LaTeX: 'LaTeX', TeX: 'TeX', quad: ' ', qquad: ' ', par: '\n\n', newline: '\n', newpage: '\n\n', clearpage: '\n\n', today: '' }
const MARK: Record<string, string> = { "'": '\u0301', '`': '\u0300', '^': '\u0302', '"': '\u0308', '~': '\u0303', '=': '\u0304', '.': '\u0307', c: '\u0327', v: '\u030c', u: '\u0306', H: '\u030b', k: '\u0328', r: '\u030a' }

/** Turn LaTeX into plain words. `maths` says what to put where a formula was. */
export function toText(src: string, maths: (tex: string) => string = (t) => t): string {
  return walk(uncomment(src.replace(/^[ \t]*%TC:ignore[\s\S]*?(^[ \t]*%TC:endignore.*$|$(?![\s\S]))/gm, '')), maths)
    .replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/([^\n])\n(?=[^\n•])/g, '$1 ').replace(/\n{2,}•/g, '\n•').replace(/\n{3,}/g, '\n\n').replace(/ +([,.;:!?])/g, '$1').replace(/\(\s*\)|\[\s*\]/g, '').replace(/ {2,}/g, ' ').trim()
}
function walk(s: string, maths: (t: string) => string): string {
  let out = ''
  for (let i = 0; i < s.length; ) {
    const c = s[i]
    if (c === '$') {
      const two = s[i + 1] === '$', from = i + (two ? 2 : 1); let j = from
      while (j < s.length && s[j] !== '$') j += s[j] === '\\' ? 2 : 1
      out += two ? '\n\n' : maths(s.slice(from, j)); i = j + (two ? 2 : 1); continue
    }
    if (c === '\\') {
      const m = /^\\([a-zA-Z]+)\*?/.exec(s.slice(i, i + 60))
      if (!m) {
        const n = s[i + 1] ?? ''
        if (n === '(' || n === '[') { const e = s.indexOf(n === '(' ? '\\)' : '\\]', i); const to = e < 0 ? s.length : e; out += n === '(' ? maths(s.slice(i + 2, to)) : '\n\n'; i = to + 2; continue }
        if (MARK[n] && /['`^"~=.]/.test(n)) { const g = group(s, i + 2), ch = g ? walk(g[0], maths) : s[i + 2] ?? ''; if (/^[A-Za-zıæø]/.test(ch)) { out += ((ch[0] === 'ı' ? 'i' : ch[0]) + MARK[n]).normalize('NFC') + ch.slice(1); i = g ? g[1] : i + 3; continue } }
        out += n === '\\' ? '\n' : /[%&#$_{}]/.test(n) ? n : n === ',' || n === ' ' || n === ';' || n === ':' ? ' ' : ''; i += 2; continue
      }
      const name = m[1]; i += m[0].length
      if (name === 'begin' || name === 'end') {
        const g = group(s, i); if (!g) continue
        i = g[1]
        if (name === 'begin' && SKIP.test(g[0])) { const e = s.indexOf(`\\end{${g[0]}}`, i); i = e < 0 ? s.length : e + g[0].length + 6; out += '\n\n'; continue }
        while (s[i] === '[') { const e = s.indexOf(']', i); if (e < 0) break; i = e + 1 }
        if (name === 'begin' && /^(list|minipage|multicols)$/.test(g[0])) for (let a; (a = group(s, i)); ) i = a[1]
        out += '\n\n'; continue
      }
      if (name === 'item') { while (/\s/.test(s[i] ?? '')) i++; if (s[i] === '[') i = Math.max(i, s.indexOf(']', i) + 1); out += '\n• '; continue }
      if (DROP.test(name) || BREAK.test(name)) {
        const star = s[i] === '*'; if (star) i++
        while (s[i] === '[') { const e = s.indexOf(']', i); if (e < 0) break; i = e + 1 }
        let g = group(s, i)
        if (BREAK.test(name)) { if (g) { out += `\n\n${walk(g[0], maths)}\n\n`; i = g[1] } continue }
        for (; g && s[i] === '{'; g = group(s, i)) { i = g[1]; if (!/^(setlength|addtolength|setcounter|addtocounter|newcommand|renewcommand|definecolor|rule|addcontentsline|markboth|fontsize|counterwithin|numberwithin)$/.test(name)) break; while (s[i] === '[') { const e = s.indexOf(']', i); if (e < 0) break; i = e + 1 } }
        out = out.replace(/~$/, ''); continue
      }
      if (/^[cvuHkr]$/.test(name)) { const g = group(s, i); if (g) { out += (g[0][0] + MARK[name]).normalize('NFC') + g[0].slice(1); i = g[1]; continue } }
      if (name === 'href') { const a = group(s, i), b = a && group(s, a[1]); if (b) { out += walk(b[0], maths); i = b[1] } continue }
      if (name in WORDS) { out += WORDS[name]; if (s[i] === '{' && s[i + 1] === '}') i += 2; else if (s[i] === ' ') i++; continue }
      while (s[i] === '[') { const e = s.indexOf(']', i); if (e < 0) break; i = e + 1 }
      continue // the braces after it hold words, so they're read as usual
    }
    if (c === '~') out += ' '
    else if (c === '{' || c === '}') { /* only grouping */ }
    else if (s.startsWith('``', i)) { out += '“'; i += 2; continue }
    else if (s.startsWith("''", i)) { out += '”'; i += 2; continue }
    else if (s.startsWith('---', i)) { out += '—'; i += 3; continue }
    else if (s.startsWith('--', i)) { out += '–'; i += 2; continue }
    else if (c === '`') out += '‘'
    else if (c === "'") out += '’'
    else out += c
    i++
  }
  return out
}
export const countWords = (t: string) => t.match(/[\p{L}\p{N}][\p{L}\p{N}’'.,/-]*/gu)?.length ?? 0
/** Just what's between \begin{document} and \end{document}. */
export function bodyOf(src: string): string { const u = uncomment(src), a = /\\begin\s*\{document\}/.exec(u); if (!a) return src; const line = u.slice(0, a.index).split('\n').length, b = u.search(/\\end\s*\{document\}/), end = b < 0 ? Infinity : u.slice(0, b).split('\n').length; const l = src.split('\n'); return l.slice(line, end === Infinity ? undefined : end - 1).join('\n') }

export interface Piece { from: number; to: number; text: string }
/** Paragraphs with the lines they came from, starting at a line. */
export function paragraphs(src: string, start = 1): Piece[] {
  const lines = src.split('\n'), out: Piece[] = [], open = lines.findIndex((l) => /^[^%]*\\begin\s*\{document\}/.test(l)), stop = lines.findIndex((l) => /^[^%]*\\end\s*\{document\}/.test(l))
  let from = 0, skip = ''
  const put = (to: number) => { if (from) { const text = toText(lines.slice(from - 1, to).join('\n'), (m) => (/^[\w\s.,]{1,6}$/.test(m) ? m : 'formula')); if (/[\p{L}\p{N}]/u.test(text)) out.push({ from, to, text }) } from = 0 }
  for (let i = Math.max(open + 1, 0); i < (stop < 0 ? lines.length : stop); i++) {
    const l = lines[i]
    if (skip) { if (l.includes(skip)) skip = ''; continue }
    if (/^\s*%TC:ignore/.test(l)) { put(i); skip = '%TC:endignore'; continue }
    const e = /^\s*\\begin\{(\w+\*?)\}/.exec(l)
    if (e && SKIP.test(e[1])) { put(i); if (!l.includes(`\\end{${e[1]}}`)) skip = `\\end{${e[1]}}`; continue }
    if (!l.trim()) { put(i); continue }
    if (/^\s*\\(chapter|(sub)*section)\b/.test(l)) { put(i); from = i + 1; put(i + 1); continue }
    from ||= i + 1
  }
  put(stop < 0 ? lines.length : stop)
  return out.filter((p) => p.to >= start)
}
