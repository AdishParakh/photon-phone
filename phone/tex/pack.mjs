// Makes the LaTeX that phones download: npm run phone:tex
// need.txt lists every file the templates opened. This adds the rest of each package they touched, and squeezes each file
// on its own, so a phone only has to unpack the ones a document asks for.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
const here = import.meta.dirname, out = path.join(here, '../public/tex'), bin = '/Library/TeX/texbin/'
const ROOT = path.resolve(execFileSync(bin + 'kpsewhich', ['-var-value=TEXMFDIST'], { encoding: 'utf8' }).trim(), '..')
const need = fs.readFileSync(path.join(here, 'need.txt'), 'utf8').trim().split('\n').filter((f) => /^texmf-dist\/(tex|fonts|bibtex|makeindex)\//.test(f) && fs.existsSync(path.join(ROOT, f)))
const want = new Set(need), size = (f) => fs.statSync(path.join(ROOT, f)).size
const DIRS = { 'texmf-dist/tex': 1.6e6, 'texmf-dist/fonts/tfm': 6e5, 'texmf-dist/fonts/vf': 6e5, 'texmf-dist/fonts/type1': 1.2e6, 'texmf-dist/fonts/enc': 4e5 }
// Whole folders for these, whatever their size.
const ALL = ['texmf-dist/tex/latex/base', 'texmf-dist/tex/latex/pgf', 'texmf-dist/tex/generic/pgf', 'texmf-dist/tex/latex/biblatex', 'texmf-dist/tex/latex/tools', 'texmf-dist/tex/generic/babel', 'texmf-dist/tex/latex/amsmath', 'texmf-dist/tex/latex/beamer', 'texmf-dist/tex/latex/pgfplots', 'texmf-dist/tex/generic/pgfplots', 'texmf-dist/fonts/type1/public/amsfonts', 'texmf-dist/fonts/tfm/public/cm', 'texmf-dist/fonts/tfm/public/amsfonts']
const list = (d) => { try { return fs.readdirSync(path.join(ROOT, d), { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(ROOT, path.join(e.parentPath, e.name))) } catch { return [] } }
const useful = (f) => /\.(tex|sty|cls|clo|def|cfg|fd|ldf|lbx|bbx|cbx|dbx|bst|csf|code\.tex|ltx|tfm|vf|pfb|enc|map|mkii|dfu|cnf|ist|lua|clg|rtx|ps|pro|dict|trsl|bib|four|eps|pdf|png|mbs|sto|hyp|ini|lco|sfd|tcode|libtex|pat)$/.test(f) && !/lua$|\/doc\//.test(f)
const dirs = new Set(ALL)
for (const f of need) { const d = path.dirname(f), lim = Object.entries(DIRS).find(([k]) => f.startsWith(k + '/'))?.[1]; if (lim && !dirs.has(d) && list(d).filter(useful).reduce((a, x) => a + size(x), 0) < lim) dirs.add(d) }
for (const d of dirs) for (const f of list(d)) if (useful(f)) want.add(f)
for (const f of fs.readFileSync(path.join(here, 'more.txt'), 'utf8').split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('#'))) {
  if (f.endsWith('/')) { for (const x of list('texmf-dist/' + f.slice(0, -1))) if (useful(x)) want.add(x); continue }
  if (f.endsWith('*')) { const d = path.dirname(f + 'x'), n = path.basename(f + 'x').slice(0, -2); for (const x of list('texmf-dist/' + d)) if (path.basename(x).startsWith(n) && useful(x)) want.add(x); continue }
  try { const p = execFileSync(bin + 'kpsewhich', [f], { encoding: 'utf8' }).trim(); if (p.startsWith(ROOT)) want.add(path.relative(ROOT, p)) } catch { console.log('not found: ' + f) }
}
// The usual Computer Modern in the sizes documents use. Other sizes borrow the nearest one, below.
const SF = 'texmf-dist/fonts/type1/public/cm-super/', near = []
for (const [st, sizes] of [['rm', '0600 0800 0900 1000 1095 1200 1440 1728 2074 2488'], ['bx', '0800 1000 1095 1200 1440 1728 2074'], ['ti', '0800 1000 1095 1200'], ['tt', '0800 0900 1000 1095 1200'], ['cc', '1000 1200'], ['bi', '1000 1200'], ['ss', '1000 1200'], ['sx', '1000 1200 1440'], ['sl', '1000 1200'], ['si', '1000']])
  for (const z of sizes.split(' ')) { const f = `${SF}sf${st}${z}.pfb`; if (fs.existsSync(path.join(ROOT, f))) want.add(f) }
for (const f of want) { const m = /cm-super\/(sf[a-z]+)(\d{4})\.pfb$/.exec(f); if (m) near.push([m[1], +m[2]]) }
const borrow = (l) => { const m = /\b(sf[a-z]+)(\d{4})\.pfb/.exec(l); if (!m) return; const n = near.filter((x) => x[0] === m[1]).sort((a, b) => Math.abs(a[1] - m[2]) - Math.abs(b[1] - m[2]))[0]; if (!n) return; const z = String(n[1]).padStart(4, '0'); return l.replace(m[0], `${m[1]}${z}.pfb`).replace(new RegExp(m[1] + m[2], 'i'), (x) => x.slice(0, -4) + z) }
const files = [], blobs = []; let at = 0, raw = 0
const add = (name, buf) => { const z = zlib.deflateRawSync(buf, { level: 9 }); files.push([name, at, z.length, buf.length]); blobs.push(z); at += z.length; raw += buf.length }
for (const f of [...want].sort()) add(f.replace(/^texmf-dist\//, ''), fs.readFileSync(path.join(ROOT, f)))
const maps = path.resolve(ROOT, 'texmf-var/fonts/map/pdftex/updmap/pdftex.map'), have = new Set([...want].map((f) => path.basename(f)))
// Only the fonts that are here, so TeX says plainly when one is missing.
add('fonts/map/pdftex/updmap/pdftex.map', Buffer.from(fs.readFileSync(maps, 'utf8').split('\n').map((l) => { const p = /<<?([\w.-]+\.pf[ab])/.exec(l); return !p || have.has(p[1]) ? l : borrow(l) }).filter((l) => l !== undefined).join('\n')))
add('web2c/texmf.cnf', fs.readFileSync(path.join(here, 'texmf.cnf')))
for (const f of ['tex/generic/config/language.dat', 'tex/generic/config/language.def', 'tex/generic/config/language.us', 'tex/generic/tex-ini-files/pdftexconfig.tex', 'web2c/cp227.tcx', 'tex/latex/tex-ini-files/pdflatex.ini']) for (const p of [path.join(ROOT, 'texmf-var', f), path.join(ROOT, 'texmf-config', f), path.join(ROOT, 'texmf-dist', f)]) if (fs.existsSync(p) && !files.some((x) => x[0] === f)) { add(f, fs.readFileSync(p)); break }
// Hyphenation for the languages people here are likely to write in. All of them would slow down every build.
const dat = files.find((x) => x[0] === 'tex/generic/config/language.dat')
if (dat) {
  const keep = /^(english|=?usenglish|=USenglish|=american|dumylang|nohyphenation|ukenglish|=british|=UKenglish|french|=patois|=francais|spanish|=espanol|italian|portuguese|=portuges|=brazilian|=brazil|dutch|ngerman|german|latin|catalan|swedish|danish|norwegian|=norsk|polish|turkish|finnish|hindi)\b/
  const src = zlib.inflateRawSync(blobs[files.indexOf(dat)]).toString().split('\n').filter((l) => keep.test(l) && (l[0] === '=' || have.has(l.split(/\s+/)[1])))
  const b = Buffer.from(src.join('\n') + '\n'), i = files.indexOf(dat), z = zlib.deflateRawSync(b, { level: 9 }), old = dat[2]
  blobs[i] = z; files[i] = [dat[0], dat[1], z.length, b.length]
  for (let j = i + 1; j < files.length; j++) files[j][1] += z.length - old
  at += z.length - old
}
const fmt = path.join(here, 'pdflatex.fmt'); if (fs.existsSync(fmt)) add('web2c/pdflatex.fmt', fs.readFileSync(fmt)); else { console.log('no pdflatex.fmt yet'); for (const f of list('texmf-dist/tex/generic/unicode-data')) if (/\.txt$/.test(f)) add(f.replace(/^texmf-dist\//, ''), fs.readFileSync(path.join(ROOT, f))) } // only needed to make it
const tree = {}; for (const [f] of files) (tree[path.dirname(f)] ??= []).push(path.basename(f))
const every = new Set(['.']); for (const d of Object.keys(tree)) for (let x = d; x !== '.'; x = path.dirname(x)) every.add(x)
add('ls-R', Buffer.from('% ls-R -- filename database for kpathsea; do not change this line.\n' + [...every].sort().map((d) => `./${d === '.' ? '' : d}:\n${[...(tree[d] ?? []), ...[...every].filter((x) => x !== '.' && path.dirname(x) === d).map((x) => path.basename(x))].join('\n')}\n`).join('\n')))
fs.mkdirSync(out, { recursive: true })
const head = Buffer.from(JSON.stringify(files)), n = Buffer.alloc(4); n.writeUInt32LE(head.length)
fs.writeFileSync(path.join(out, 'latex.pack'), Buffer.concat([n, head, ...blobs]))
const top = Object.entries(files.reduce((a, [f, , z]) => { const k = f.split('/').slice(0, 4).join('/'); a[k] = (a[k] ?? 0) + z; return a }, {})).sort((a, b) => b[1] - a[1]).slice(0, 22)
console.log(files.length, 'files', (raw / 1048576).toFixed(1), 'MB, squeezed to', (at / 1048576).toFixed(1)); for (const [k, v] of top) console.log((v / 1048576).toFixed(2).padStart(6), k)
