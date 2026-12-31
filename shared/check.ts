// Looks a document over before it's handed in.
import { docFor, findTemplate } from './ib.ts'
import { findMore } from './templates.ts'
import { countWords, group, toText, uncomment } from './text.ts'

export interface Finding { level: 'fix' | 'look'; text: string; file?: string; line?: number }
export interface Report { findings: Finding[]; good: string[]; sections: { title: string; level: number; words: number; file: string; line: number }[]; characters: number; template?: string }
export interface CheckInput { files: Record<string, string>; order: string[]; root: string; bib: Record<string, string>; template?: string; names?: string[]; words?: { text: number; headers: number }; pages?: number; problems?: { severity: string; message: string; file: string; line: number }[] }
interface Line { file: string; line: number; t: string }

/** The document as one run of lines, with \input files in their places. */
export function flatten(files: Record<string, string>, root: string, order: string[] = []): Line[] {
  const seen = new Set<string>(), dir = root.includes('/') ? root.slice(0, root.lastIndexOf('/') + 1) : ''
  const read = (f: string): Line[] => {
    if (seen.has(f)) return []
    seen.add(f)
    const src = files[f] ?? '', raw = src.split('\n'), clean = uncomment(src).split('\n')
    return clean.flatMap((t, i): Line[] => {
      const here = { file: f, line: i + 1, t: /^\s*%TC:(end)?ignore/.test(raw[i]) ? raw[i].trim() : t }, m = /\\(?:input|include|subfile)\s*\{([^}#]+)\}/.exec(t)
      if (!m) return [here]
      const at = [m[1], `${m[1]}.tex`].map((x) => (dir + x).replace(/^\.\//, '')).find((x) => x in files)
      return at ? [{ ...here, t: t.replace(m[0], '') }, ...read(at)] : [here]
    })
  }
  const all = read(root), rest = order.filter((f) => !seen.has(f) && files[f] !== undefined && /\.tex$/.test(f)).flatMap(read)
  const end = all.findIndex((l) => /\\end\s*\{document\}/.test(l.t))
  return end < 0 ? [...all, ...rest] : [...all.slice(0, end), ...rest, ...all.slice(end)]
}
const many = (n: number, one: string, more = one + 's') => `${n} ${n === 1 ? one : more}`

export function checkDoc(d: CheckInput): Report {
  const F: Finding[] = [], good: string[] = [], t = findTemplate(d.template), more = findMore(d.template), doc = t && docFor(t, d.root)
  const lines = flatten(d.files, d.root, d.order), open = lines.findIndex((l) => /\\begin\s*\{document\}/.test(l.t)), shut = lines.findIndex((l) => /\\end\s*\{document\}/.test(l.t))
  const pre = lines.slice(0, Math.max(0, open)), body = lines.slice(open + 1, shut < 0 ? undefined : shut)
  const add = (level: Finding['level'], text: string, l?: Line) => { F.push({ level, text, file: l?.file, line: l?.line }) }
  const some = (level: Finding['level'], hits: Line[], text: (n: number) => string) => { if (hits.length) add(level, text(hits.length), hits[0]) }

  // ----- does it build, and is it the right size -----
  const errs = (d.problems ?? []).filter((p) => p.severity === 'error'), warns = (d.problems ?? []).filter((p) => p.severity !== 'error')
  if (errs.length) add('fix', `${many(errs.length, 'error')} from LaTeX: ${errs[0].message}`, { file: errs[0].file, line: errs[0].line, t: '' }); else good.push('It builds without errors.')
  for (const w of warns.slice(0, 5)) add('fix', w.message, { file: w.file, line: w.line, t: '' })
  const limit = doc?.limit ?? more?.words, n = (d.words?.text ?? 0) + (t?.headers ? d.words?.headers ?? 0 : 0)
  if (limit && d.words) { if (n > limit) add('fix', `${n.toLocaleString('en')} words, which is ${(n - limit).toLocaleString('en')} over the limit of ${limit.toLocaleString('en')}.`); else good.push(`${n.toLocaleString('en')} words, within the limit of ${limit.toLocaleString('en')}.`) }
  const least = doc?.min ?? more?.least
  if (least && d.words && n < least) add('look', `${n.toLocaleString('en')} words, below the ${least.toLocaleString('en')} expected.`)
  if (t?.pages && d.pages) { if (d.pages > t.pages[1] + 1) add('look', `${d.pages} pages. It should be ${t.pages[0]} to ${t.pages[1]}, not counting the cover.`); else good.push(`${d.pages} pages.`) }
  const total = pre.find((l) => /\\newcommand\{\\ibwordtotal\}/.test(l.t)), said = total && +(/\\ibwordtotal\}\{([^}]*)\}/.exec(total.t)?.[1] ?? '').replace(/\D/g, '')
  if (total && d.words && said !== n) add('fix', `The front page says ${(said || 0).toLocaleString('en')} words, but the count is ${n.toLocaleString('en')}.`, total)

  const typed = !total && /word\s*count\D{0,20}?(\d[\d,]*)/i.exec(body.slice(0, 80).map((l) => l.t).join('\n')), told = typed ? +typed[1].replace(/\D/g, '') : 0
  if (told && d.words && Math.abs(told - n) > n * 0.01) add('look', `The front page says ${told.toLocaleString('en')} words, but Photon counts ${n.toLocaleString('en')}. Check what each one includes.`, body.find((l) => /word\s*count/i.test(l.t)))
  if (!t && !more) add('look', 'Photon doesn’t know what this document is for, so it hasn’t checked a word limit or looked for your name. Choose above.')

  // ----- things left behind -----
  if (t) {
    const who = new Set((d.names ?? []).map((x) => x.trim()).filter((x) => x.length > 3))
    for (const l of pre) { const m = /\\author\s*(?:\[[^\]]*\])?\s*\{(.+)\}/.exec(l.t); if (m && /[A-Za-z]{2}/.test(m[1].replace(/\\\w+/g, ''))) add('fix', 'It gives an author. IB work is marked without names.', l) }
    let found = false
    for (const x of who) { const re = new RegExp(`(?<![\\p{L}])${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}(?![\\p{L}])`, 'iu'), hit = lines.filter((l) => re.test(l.t) && !/\\author/.test(l.t)); if (hit.length) { found = true; some('fix', hit, (k) => `Your name, “${x}”, appears ${k === 1 ? 'once' : `${k} times`}. IB work is marked without names.`) } }
    if (who.size && !found && !F.some((f) => /author/.test(f.text))) good.push('Your name isn’t in it.')
    some('fix', pre.filter((l) => /\\newcommand\{\\ib\w+\}\{\s*(abc123|\\ldots(\{\})?|…)?\s*\}/.test(l.t) || /\\title\{.*\\ldots/.test(l.t)), (k) => `${many(k, 'blank')} left at the top of the document.`)
  }
  some('fix', body.filter((l) => /\\hint\s*\{/.test(l.t)), (k) => `${many(k, 'grey template note')} still showing. Delete ${k === 1 ? 'it' : 'them'}, or change “hints” to “nohints” near the top.`)
  some('fix', body.filter((l) => /\b(TODO|FIXME|XXX|TBC|TBD)\b|\\todo\b|\blorem ipsum\b|\[(citation needed|insert[^\]]*)\]/i.test(l.t) && !/\\label/.test(l.t)), (k) => `${many(k, 'reminder')} to yourself, such as TODO.`)
  some('look', body.filter((l) => /(^|[^?])\?\?($|[^?])/.test(l.t)), (k) => `“??” appears ${k === 1 ? 'once' : `${k} times`}.`)

  // ----- figures, tables and links -----
  const all = body.map((l) => l.t).join('\n'), refs = new Set([...all.matchAll(/\\(?:[a-zA-Z]*ref|hyperref)\*?(?:\[([^\]]*)\])?\s*\{([^}]*)\}/g)].flatMap((m) => `${m[1] ?? ''},${m[2]}`.split(',').map((x) => x.trim())))
  let lonely: { what: string; l: Line }[] = [], floats = 0
  for (let i = 0; i < body.length; i++) {
    const m = /\\begin\s*\{(figure|table|wrapfigure|longtable|sidewaystable)\*?\}/.exec(body[i].t); if (!m) continue
    let j = i; while (j < body.length && !body[j].t.includes(`\\end{${m[1]}`)) j++
    const x = body.slice(i, j + 1).map((l) => l.t).join('\n'), what = /table/.test(m[1]) ? 'table' : 'figure', label = [...x.matchAll(/\\label\s*\{([^}]*)\}/g)].map((k) => k[1]); floats++
    if (!/\\caption/.test(x)) add('fix', `This ${what} has no caption.`, body[i])
    else if (/\\caption(\[[^\]]*\])?\{\s*(Describe this \w+|What does[^}]*|\\ldots)?\s*\}/.test(x)) add('fix', `This ${what}’s caption still needs writing.`, body[i])
    else if (!label.some((k) => refs.has(k))) lonely.push({ what, l: body[i] })
    i = j
  }
  if (lonely.length) add('look', `${many(lonely.length, 'figure or table', 'figures or tables')} never mentioned in the text. Use Refer to, so the reader knows when to look.`, lonely[0].l)
  else if (floats) good.push('Every figure and table is mentioned in the text.')

  // ----- sources -----
  const entries = new Map<string, { fields: Record<string, string>; type: string; at: Line }>()
  for (const [file, src] of Object.entries(d.bib)) for (const m of src.matchAll(/^[ \t]*@(\w+)\s*\{\s*([^,\s}]+)\s*,/gm)) {
    if (/^(string|comment|preamble)$/i.test(m[1])) continue
    const g = group(src, m.index + m[0].indexOf('{')), fields: Record<string, string> = {}
    for (const f of (g?.[0] ?? '').matchAll(/(?:^|,)\s*(\w+)\s*=\s*/g)) fields[f[1].toLowerCase()] = (g![0].slice(f.index + f[0].length).match(/^[{"\s]*([^\s{}",])/)?.[1] ?? '')
    entries.set(m[2], { fields, type: m[1].toLowerCase(), at: { file, line: src.slice(0, m.index + m[0].indexOf('@')).split('\n').length, t: '' } })
  }
  const cited = new Set<string>()
  for (const m of all.matchAll(/\\(?:[a-zA-Z]*cite[a-zA-Z]*)\*?(?:\s*\[[^\]]*\]){0,2}\s*\{([^}]*)\}/g)) for (const k of m[1].split(',')) if (k.trim()) cited.add(k.trim())
  if (entries.size) {
    if (!cited.has('*')) {
      const spare = [...entries].filter(([k]) => !cited.has(k))
      if (spare.length) add('look', `${many(spare.length, 'source')} in your list ${spare.length === 1 ? 'is' : 'are'} never cited: ${spare.slice(0, 6).map(([k]) => k).join(', ')}${spare.length > 6 ? '…' : ''}.`, spare[0][1].at); else good.push(`All ${entries.size} sources are cited.`)
    }
    for (const [k, e] of entries) {
      if (!cited.has(k) && !cited.has('*')) continue
      const miss = [...(!e.fields.author && !e.fields.editor && !e.fields.organization && !e.fields.key ? ['author'] : []), ...(!e.fields.title ? ['title'] : []), ...(!e.fields.year && !e.fields.date ? ['year'] : []), ...(/^(online|www|electronic)$/.test(e.type) && e.fields.url && !e.fields.urldate ? ['date you read it'] : [])]
      if (miss.length) add('look', `The source “${k}” has no ${miss.join(' or ')}.`, e.at)
    }
  }

  // ----- the writing -----
  const sections: Report['sections'] = []
  let block: Line[] = [], head: { title: string; level: number; at: Line } | undefined, twice: Line[] = [], ignoring = false
  const flush = () => { const text = toText(block.map((l) => l.t).join('\n')), words = countWords(text); if (head) sections.push({ title: head.title, level: head.level, words, file: head.at.file, line: head.at.line }); else if (words > 15) sections.push({ title: 'Before the first heading', level: 1, words, file: block[0].file, line: block[0].line }); block = [] }
  for (const l of body) {
    if (/^\s*%TC:ignore/.test(l.t)) ignoring = true
    const m = /\\(chapter|section|subsection|subsubsection)(\*?)\s*(?:\[[^\]]*\])?\s*\{/.exec(l.t)
    if (m) { flush(); const g = group(l.t, m.index + m[0].length - 1); head = { title: toText(g?.[0] ?? '') || 'Untitled', level: ['chapter', 'section', 'subsection', 'subsubsection'].indexOf(m[1]), at: l }; block = [{ ...l, t: g ? l.t.slice(g[1]) : '' }] } else if (!ignoring && !/^\s*%TC/.test(l.t)) block.push(l)
    if (/^\s*%TC:endignore/.test(l.t)) ignoring = false
    if (/(?<![\p{L}\\{'’-])(\p{L}{2,})\s+\1(?![\p{L}'’-])/iu.test(l.t.replace(/\$[^$]*\$/g, ' x1 ')) && !/\b(had had|that that)\b/i.test(l.t) && !/\\(begin|multicolumn|usepackage)|&/.test(l.t)) twice.push(l)
  }
  flush()
  some('look', twice, (k) => `The same word is typed twice in a row ${k === 1 ? 'here' : `in ${k} places`}.`)
  const s2 = sections.filter((s, i) => !s.words && !(sections[i + 1]?.level > s.level) && !/^(references|bibliography|works cited|appendix|appendices)/i.test(s.title))
  // A heading with only a figure, a table or an equation under it isn't empty.
  for (const s of s2) { const i = body.findIndex((l) => l.file === s.file && l.line === s.line), k = body.slice(i + 1).findIndex((l) => /\\(chapter|(sub)*section)\b/.test(l.t)), part = body.slice(i + 1, k < 0 ? undefined : i + 1 + k).map((l) => l.t).join('').trim(); if (!part) add('fix', `“${s.title}” has nothing under it.`, body[i]) }
  if (t) {
    const quoted = /(“[^”]*”|``[\s\S]*?'')/g, plainLines = body.filter((l) => /\b(can|don|won|isn|aren|doesn|didn|wasn|weren|couldn|shouldn|wouldn|haven|hasn)['’]t\b|\b(it|that|there|let)['’]s\b(?=\s+(a|an|the|not|been|going|important))|\b(I|we|they|you)['’](m|re|ve|ll|d)\b/i.test(l.t.replace(quoted, ' ')))
    some('look', plainLines, (k) => `${many(k, 'line has a short form', 'lines have short forms')} such as “don’t”. Formal writing usually spells them out.`)
  }
  const long = toText(body.filter((l) => !/^\s*%TC/.test(l.t)).map((l) => l.t).join('\n'), () => 'x').split(/(?<=[.!?])\s+(?=[A-Z“])|\n+/).map((x) => ({ x, n: countWords(x) })).filter((x) => x.n > 45)
  if (long.length) { const start = long[0].x.split(/\s+/).slice(0, 8).join(' '), first = long[0].x.split(/\s+/).slice(0, 3).join(' '); add('look', `${many(long.length, 'sentence is', 'sentences are')} over 45 words long. The first starts “${start}…”`, body.find((l) => l.t.includes(first))) }
  const characters = toText(body.map((l) => l.t).join('\n')).length
  if (more?.characters) { if (characters > more.characters) add('fix', `${characters.toLocaleString('en')} characters, over the limit of ${more.characters.toLocaleString('en')}.`); else good.push(`${characters.toLocaleString('en')} of ${more.characters.toLocaleString('en')} characters.`) }
  return { findings: F.sort((a, b) => +(a.level === 'look') - +(b.level === 'look')), good, sections, characters, template: t?.id ?? more?.id }
}
