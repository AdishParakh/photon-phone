import { flatten } from '../../shared/check.ts'
import { countWords, group, toText } from '../../shared/text.ts'

export interface Words { text: number; headers: number; other: number }
const NOT = /^(lstlisting|minted|verbatim|Verbatim|longtable|tabular\*?|tabularx|tikzpicture|circuitikz|axis|algorithm|algorithmic|equation\*?|align\*?|gather\*?|multline\*?|eqnarray\*?|displaymath|math|flalign\*?|alignat\*?|thebibliography|comment)$/

/** Counts words by the same rules as the Mac app: no maths, tables, code, sources or citations. Headings, and captions and footnotes, are kept apart. */
export function count(files: Record<string, string>, root: string): Words {
  let on = true
  const drop = new Map<string, string[]>(), out: string[] = []
  for (const v of Object.values(files)) for (const m of v.matchAll(/^[ \t]*%\s*TC:macro\s+\\(\w+)\s+\[([^\]]*)\]/gm)) drop.set(m[1], m[2].split(','))
  const skip = new Set<string>()
  for (const v of Object.values(files)) for (const m of v.matchAll(/^[ \t]*%\s*TC:envir\s+(\w+\*?)\s.*\bignore\b/gm)) skip.add(m[1])
  let inside = false
  for (const l of flatten(files, root)) {
    if (/^%TC:ignore/.test(l.t)) on = false
    else if (/^%TC:endignore/.test(l.t)) { on = true; continue }
    if (!inside) { const a = /\\begin\s*\{document\}/.exec(l.t); if (!a) continue; inside = true; if (on) out.push(l.t.slice(a.index + a[0].length)); continue }
    if (/\\end\s*\{document\}/.test(l.t)) break
    if (on) out.push(l.t)
  }
  let s = out.join('\n')
  // The title is a heading too, even though it's set above the text.
  const pre = String(files[root] ?? '').split(/\\begin\s*\{document\}/)[0], ti = /^[^%\n]*\\title\s*(?=\{)/m.exec(pre), title = ti && group(pre, ti.index + ti[0].length)?.[0]
  // Whole environments that hold no prose.
  for (let from = 0; ; ) {
    const m = /\\begin\s*\{([^}]*)\}/g
    m.lastIndex = from
    const a = m.exec(s)
    if (!a) break
    if (!NOT.test(a[1]) && !skip.has(a[1])) { from = a.index + a[0].length; continue }
    const e = s.indexOf(`\\end{${a[1]}}`, a.index)
    s = s.slice(0, a.index) + ' ' + (e < 0 ? '' : s.slice(e + a[1].length + 6))
    from = a.index
  }
  const heads: string[] = title ? [title] : [], notes: string[] = [], pull = (re: RegExp, into: string[] | undefined, n = 1) => {
    for (;;) {
      const a = re.exec(s)
      if (!a) return
      let i = a.index + a[0].length
      for (let k = 0; k < n; k++) {
        while (/\s/.test(s[i] ?? '')) i++
        while (s[i] === '[') { const e = s.indexOf(']', i); if (e < 0) break; i = e + 1 }
        const g = group(s, i)
        if (!g) break
        into?.push(g[0]); i = g[1]
      }
      s = s.slice(0, a.index) + ' ' + s.slice(Math.max(i, a.index + 1))
    }
  }
  for (const [k, args] of drop) pull(new RegExp(`\\\\${k}(?![A-Za-z])`), undefined, args.length)
  pull(/\\(?:part|chapter|(?:sub)*section|(?:sub)?paragraph)\*?(?=\s*[[{])/, heads)
  pull(/\\(?:caption|footnote|footnotetext|marginpar|thanks)\*?(?=\s*[[{])/, notes)
  pull(/\\(?:foot)?(?:cites|parencites|Parencites|textcites|Textcites|autocites|Autocites|supercites|smartcites)(?=\s*[[{(])/, undefined, 2)
  pull(/\\(?:SI|qty)(?=\s*[[{])/, undefined, 2); pull(/\\(?:si|unit|num|ang)(?=\s*[[{])/, undefined)
  s = s.replace(/\\(begin|end)\s*\{(figure|table|wrapfigure|titlepage)\*?\}(\[[^\]]*\])?(\{[^}]*\})*/g, ' ')
  const n = (t: string) => countWords(toText(t, () => ' '))
  return { text: n(s), headers: heads.reduce((a, t) => a + n(t), 0), other: notes.reduce((a, t) => a + n(t), 0) }
}
