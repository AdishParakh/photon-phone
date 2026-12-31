export interface Diagnostic { file: string; line: number; severity: 'error' | 'warning'; message: string }

/** Turn a TeX log into a list of problems, in plain words where there's a well-known cause. */
export function parseLog(log: string, resolve: (p: string) => string | undefined, root: string): Diagnostic[] {
  const out: Diagnostic[] = []
  const seen = new Set<string>()
  const add = (d: Diagnostic) => {
    const k = `${d.file}:${d.line}:${d.message}`
    if (!seen.has(k)) { seen.add(k); out.push(d) }
  }
  const files: (string | null)[] = []
  const current = () => { for (let i = files.length - 1; i >= 0; i--) if (files[i]) return files[i]!; return root }
  const lines = log.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    let m: RegExpExecArray | null
    if ((m = /^(.+?\.\w{1,5}):(\d+): (.*)$/.exec(l))) {
      const file = resolve(m[1])
      let msg = m[3].replace(/^(?:LaTeX|Package (\S+)|Class (\S+)) Error: /, (_a, p, c) => (p || c ? `${p || c}: ` : ''))
      if (/^Undefined control sequence/.test(msg)) {
        for (let j = i + 1; j < Math.min(i + 12, lines.length); j++) {
          const u = /^l\.\d+ .*?(\\[A-Za-z@]+|\\.)\s*$/.exec(lines[j])
          if (u) { msg = `Unknown command ${u[1]}`; break }
        }
      }
      add({ file: file ?? root, line: file ? +m[2] : 1, severity: 'error', message: plain(msg) })
      continue
    }
    if (l.startsWith('! ')) {
      const at = /^l\.(\d+)/.exec(lines.slice(i + 1, i + 12).find((x) => /^l\.\d+/.test(x)) ?? '')
      if (!/^! {1,2}==>/.test(l)) add({ file: current(), line: at ? +at[1] : 1, severity: 'error', message: plain(l.slice(2)) })
      continue
    }
    if ((m = /^(?:LaTeX|Package (\S+)|Class (\S+))(?: \S+)? Warning: (.*)$/.exec(l))) {
      let msg = m[3]
      for (let j = i + 1; j < lines.length && /^\(\S+\)\s{2,}/.test(lines[j]); j++) msg += ' ' + lines[j].replace(/^\(\S+\)\s+/, '')
      const at = /on input line (\d+)/.exec(msg)
      const useful = !/Font shape/.test(msg) && /undefined|multiply defined|not found|No file|Empty bibliography/i.test(msg) && !/^There were|Label\(s\) may/.test(msg)
      if (useful) add({ file: current(), line: at ? +at[1] : 1, severity: 'warning', message: msg.replace(/\s+on input line \d+\.?/, '').replace(/ on page \d+/, '').trim() })
      continue
    }
    if (l.length > 4000) continue
    for (const p of l.matchAll(/\(((?:\.{0,2}\/|[\w-])[^()\n]*?\.(?:tex|sty|cls|bbl|aux|toc|out|def|cfg|clo|ltx|fd|lbx|bbx|cbx|dfu|mkii|lof|lot|trsl))|\(|\)/g)) {
      if (p[1]) files.push(resolve(p[1]) ?? null)
      else if (p[0] === '(') files.push(null)
      else files.pop()
    }
  }
  return out
}

function plain(m: string): string {
  if (/^Missing \$ inserted/.test(m)) return 'Missing $: this needs to be in maths mode (or a $ was never closed)'
  if (/^Missing \} inserted/.test(m)) return 'Missing closing brace }'
  if (/^Extra \}, or forgotten/.test(m)) return 'Extra closing brace }, or a $ was never opened'
  if (/^Runaway argument|^Paragraph ended before/.test(m)) return `${m} (usually a missing closing brace)`
  return m
}
