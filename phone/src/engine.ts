import { inflateSync } from 'fflate'

/** What the LaTeX and Biber programs look like from outside. Both are programs compiled for the web by the BusyTeX projects. */
type Factory = (m: Record<string, unknown>) => Promise<any>
export interface Parts { tex: Factory; texWasm: WebAssembly.Module; pack: Uint8Array; biber?: () => Promise<{ make: Factory; wasm: WebAssembly.Module; data: string }> }
export type Files = Record<string, string | Uint8Array>
export interface Built { ok: boolean; pdf?: Uint8Array; log: string; sync?: Uint8Array; aux: string; ms: number; steps: string[]; settled: boolean }

const ENV = { HOME: '/work', USER: 'photon', LOGNAME: 'photon', PATH: '/bin', TEXMFROOT: '/t', TEXMFDIST: '/t', TEXMFMAIN: '/t', TEXMFVAR: '/t', TEXMFSYSVAR: '/t', TEXMFCNF: '/t/web2c', TEXMF: '!!/t', TEXMFDBS: '!!/t', TEXMFLOG: '/tmp/texmf.log', TEXFORMATS: '/fmt:/t/web2c', max_print_line: '10000', error_line: '254', half_error_line: '238' }
export const hash = (s: string) => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 33) ^ c } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length }
const text = (u: Uint8Array | string | undefined) => (u === undefined ? '' : typeof u === 'string' ? u : new TextDecoder().decode(u))
const failed = (log: string) => /^! |^[^\n]+?\.\w{1,5}:\d+: /m.test(log)

export class Engine {
  private m: any
  private head!: Uint8Array
  private out = ''
  private sent = new Map<string, string | Uint8Array>()
  private preset = ''
  private presetDeps: string[] = []
  private bad = new Set<string>()
  private cited = ''
  private name = ''
  private project = ''
  whyNot = ''
  /** For each program run: how long it took, and how long the clean-up after it took. */
  times: [number, number][] = []
  get heap() { return this.m.HEAPU8.length / 1048576 }
  private parts: Parts
  private constructor(parts: Parts) { this.parts = parts }

  static async start(parts: Parts) {
    const e = new Engine(parts)
    const say = (s: string) => { e.out += s + '\n' }
    // The settings are read once, as the program loads, so they have to go in first.
    const setup: Record<string, any> = {
      preRun: [() => { Object.assign(setup.ENV, ENV) }], thisProgram: '/bin/busytex', noInitialRun: true, print: say, printErr: say,
      instantiateWasm(imports: WebAssembly.Imports, ok: (i: WebAssembly.Instance) => void) { void WebAssembly.instantiate(parts.texWasm, imports).then(ok); return {} },
    }
    e.m = await parts.tex(setup)
    for (const d of ['/work', '/fmt', '/t', '/bin']) try { e.m.FS.mkdir(d) } catch { /* there already */ }
    e.m.FS.writeFile('/bin/busytex', '')
    e.mount(parts.pack)
    // Programs leave their memory dirty when they finish. Everything above the starting data is empty, so that can be put back.
    const h: Uint8Array = e.m.HEAPU8, w = new Uint32Array(h.buffer, 0, h.length >> 2)
    let i = w.length - 1
    while (i > 0 && !w[i]) i--
    e.head = h.slice(0, (i + 1) * 4)
    return e
  }
  /** Lists every file in the pack, but unpacks each one only when LaTeX first opens it. */
  private mount(pack: Uint8Array) {
    const FS = this.m.FS, n = new DataView(pack.buffer, pack.byteOffset).getUint32(0, true), base = 4 + n, made = new Set(['/t'])
    const mk = (d: string) => { if (made.has(d)) return; mk(d.slice(0, d.lastIndexOf('/'))); FS.mkdir(d); made.add(d) }
    for (const [f, at, z, size] of JSON.parse(text(pack.subarray(4, base))) as [string, number, number, number][]) {
      const p = '/t/' + f
      mk(p.slice(0, p.lastIndexOf('/')))
      const node = FS.mknod(p, 0o100444, 0)
      let have: Uint8Array | undefined
      Object.defineProperty(node, 'contents', { get: () => (have ??= size ? inflateSync(pack.subarray(base + at, base + at + z), { out: new Uint8Array(size) }) : new Uint8Array(0)), set: () => {} })
      node.usedBytes = size
    }
  }
  run(args: string[]) {
    const { m } = this, FS = m.FS, open = new Set(FS.streams.filter(Boolean).map((s: any) => s.fd))
    this.out = ''
    let code = 0
    const t0 = performance.now()
    try { code = m.callMain(args); m._flush_streams?.() } catch (e: any) { code = typeof e?.status === 'number' ? e.status : 1; if (typeof e?.status !== 'number') this.out += String(e) }
    for (const s of [...FS.streams]) if (s && !open.has(s.fd)) try { FS.close(s) } catch { /* closed already */ }
    const t1 = performance.now()
    m.HEAPU8.fill(0); m.HEAPU8.set(this.head)
    this.times.push([Math.round(t1 - t0), Math.round(performance.now() - t1)])
    return { code, out: this.out }
  }
  read(p: string): Uint8Array | undefined { try { return this.m.FS.readFile(p) } catch { return undefined } }
  private rm(p: string) { try { this.m.FS.unlink(p) } catch { /* not there */ } }
  private write(p: string, v: string | Uint8Array) {
    const FS = this.m.FS
    let d = ''
    for (const x of p.split('/').slice(1, -1)) { d += '/' + x; try { FS.mkdir(d) } catch { /* there already */ } }
    FS.writeFile(p, v)
  }
  /** Make the plain LaTeX starting point that the pack carries. Only needed when the pack itself is being made. */
  format() {
    const r = this.run(['pdflatex', '-ini', '-etex', '-interaction=nonstopmode', '-output-directory=/fmt', '-jobname=pdflatex', '-progname=pdflatex', '-translate-file=cp227.tcx', 'pdflatex.ini'])
    return { ...r, fmt: this.read('/fmt/pdflatex.fmt') }
  }

  private put(files: Files, root: string, project: string) {
    if (project !== this.project) {
      // Nothing one document leaves behind may reach another.
      const FS = this.m.FS, empty = (d: string) => { for (const f of FS.readdir(d)) { if (f === '.' || f === '..') continue; const p = d + '/' + f; if (FS.isDir(FS.stat(p).mode)) { empty(p); FS.rmdir(p) } else FS.unlink(p) } }
      FS.chdir('/'); empty('/work'); this.sent.clear(); this.rm('/fmt/photonpre.fmt'); this.preset = this.cited = ''; this.presetDeps = []; this.project = project
    }
    for (const [p, v] of Object.entries(files)) if (this.sent.get(p) !== v) { this.write('/work/' + p, v); this.sent.set(p, v) }
    for (const p of [...this.sent.keys()]) if (!(p in files)) { this.rm('/work/' + p); this.sent.delete(p) }
    this.name = root.replace(/^.*\//, '').replace(/\.tex$/, '')
    this.m.FS.chdir('/work/' + root.replace(/[^/]*$/, ''))
  }
  /** Load every package once and keep the result, so later builds start at \begin{document}. */
  private quick(files: Files, root: string, steps: string[]) {
    const src = text(files[root]), at = /^(?:[^%\n]|\\%)*?\\begin\s*\{document\}/m.exec(src)
    if (!at) return false
    const key = () => hash(root + src.slice(0, at.index) + this.presetDeps.map((d) => d + text(files[d])).join('\0'))
    if (key() === this.preset) return true
    if (this.bad.has(key())) return false
    const t = performance.now()
    this.rm('/fmt/photonpre.fmt')
    const r = this.run(['pdflatex', '-ini', '-progname=pdflatex', '-recorder', '-interaction=nonstopmode', '-jobname=photonpre', '-output-directory=/fmt', '&pdflatex', 'mylatexformat.ltx', `"${this.name}.tex"`])
    const took = Math.round(performance.now() - t)
    if (r.code || !this.read('/fmt/photonpre.fmt')) { this.bad.add(key()); this.preset = ''; steps.push(`no preamble ${took}`); this.whyNot = r.out; return false }
    const dir = root.replace(/[^/]*$/, '')
    this.presetDeps = [...new Set(text(this.read('/fmt/photonpre.fls')).split('\n').filter((l) => l.startsWith('INPUT ')).map((l) => l.slice(6).replace(/^\/work\//, '').replace(/^\.\//, '')).map((l) => (l in files ? l : dir + l)))].filter((f) => f in files && f !== root)
    this.preset = key()
    steps.push(`preamble ${took}`)
    return true
  }
  /** A fingerprint of everything one pass of LaTeX leaves for the next. */
  private left() {
    const FS = this.m.FS
    let s = ''
    const walk = (d: string) => {
      for (const f of FS.readdir(d)) {
        if (f === '.' || f === '..') continue
        const p = d + '/' + f
        if (FS.isDir(FS.stat(p).mode)) walk(p)
        else if (/\.(aux|toc|lof|lot|out|idx|nav|bbl)$/.test(f)) s += f + hash(text(this.read(p)))
      }
    }
    walk('/work')
    return s
  }
  /** Build a document. `early` gets each good page as soon as there is one, before the references have settled. */
  async build(files: Files, root: string, project = '', early?: (b: Built) => void, stale?: () => boolean): Promise<Built> {
    const t0 = performance.now(), steps: string[] = []
    this.put(files, root, project)
    const n = this.name
    let quick = this.quick(files, root, steps), log = '', note = '', pdf: Uint8Array | undefined, sync: Uint8Array | undefined
    const pass = () => {
      const t = performance.now()
      this.rm(n + '.pdf'); this.rm(n + '.log')
      const r = this.run(['pdflatex', `-fmt=${quick ? 'photonpre' : 'pdflatex'}`, '-progname=pdflatex', '-synctex=1', '-interaction=nonstopmode', '-file-line-error', n + '.tex'])
      log = text(this.read(n + '.log')) || `! LaTeX didn’t start.\n${r.out}`
      const p = this.read(n + '.pdf')
      if (p?.length) { pdf = p; sync = this.read(n + '.synctex.gz') }
      steps.push(`${quick ? 'quick' : 'plain'} ${Math.round(performance.now() - t)}`)
    }
    const now = (settled: boolean): Built => ({ ok: !failed(log + note) && !!pdf, pdf, log: log + note, sync, aux: text(this.read(n + '.aux')), ms: Math.round(performance.now() - t0), steps, settled })
    let was = this.left()
    pass()
    if (quick && failed(log)) {
      // Make sure the shortcut isn't what broke it.
      quick = false
      pass()
      if (!failed(log)) { this.bad.add(this.preset); this.preset = '' }
    }
    // A broken page can still be shown, but there's no point settling its references.
    if (failed(log)) return now(true)
    const bibs = Object.keys(files).filter((f) => /\.bib$/.test(f)).map((f) => text(files[f])).join('\0')
    for (let i = 0; i < 4; i++) {
      const bcf = text(this.read(n + '.bcf')), aux = text(this.read(n + '.aux')), after = this.left()
      const old = !bcf && /\\bibdata\{/.test(aux), cites = bcf ? hash(bcf + bibs) : old ? hash((aux.match(/\\(citation|bibdata|bibstyle)\{.*/g) ?? []).join() + bibs) : ''
      const tool = cites && cites !== this.cited && (old || /<bcf:citekey/.test(bcf))
      if (!tool && after === was) break
      early?.(now(false))
      await new Promise((r) => setTimeout(r))
      if (stale?.()) return now(false)
      if (tool) {
        const t = performance.now()
        this.cited = cites
        if (old) { this.rm(n + '.blg'); const r = this.run(['bibtex8', '--wolfgang', n]); if (r.code > 1 || !this.read(n + '.bbl')?.length) note = `\n! BibTeX: ${(text(this.read(n + '.blg')) || r.out).trim().slice(-600)}\n` }
        else { const b = await this.biber(n, files); if (b.text) this.write(this.m.FS.cwd() + '/' + n + '.bbl', b.text); else note = `\n! Biber: ${b.why}\n` }
        steps.push(`${old ? 'bibtex' : 'biber'} ${Math.round(performance.now() - t)}`)
      }
      was = this.left()
      pass()
      if (failed(log)) break
    }
    return now(true)
  }
  private async biber(n: string, files: Files): Promise<{ text?: string; why?: string }> {
    if (!this.parts.biber) return { why: 'citations aren’t available here.' }
    const b = await this.parts.biber()
    let out = ''
    const say = (s: string) => { out += s + '\n' }
    const m = await b.make({
      noInitialRun: true, print: say, printErr: say, locateFile: (p: string) => (p.endsWith('.data') ? b.data : p),
      instantiateWasm(i: WebAssembly.Imports, ok: (x: WebAssembly.Instance) => void) { void WebAssembly.instantiate(b.wasm, i).then(ok); return {} },
    })
    const D = '/home/web_user/biber'
    m.FS.chdir(D)
    m.FS.writeFile(`${D}/${n}.bcf`, this.read(n + '.bcf'))
    // Biber looks for sources next to the document, by the names the document uses.
    for (const [p, v] of Object.entries(files)) {
      if (!/\.bib$/.test(p)) continue
      const dir = p.replace(/[^/]*$/, '')
      if (dir) { m.FS.createPath(D, dir, true, true); m.FS.writeFile(`${D}/${p.slice(dir.length)}`, v) }
      m.FS.writeFile(`${D}/${p}`, v)
    }
    let code = 1
    try { code = m.callMain(['/opt/perl-wasm/bin/biber', '--output-format=bbl', `--outfile=${n}.bbl`, '--nolog', n + '.bcf']) } catch (e: any) { code = typeof e?.status === 'number' ? e.status : 1; if (typeof e?.status !== 'number') out += e }
    try { const t = m.FS.readFile(`${D}/${n}.bbl`, { encoding: 'utf8' }); if (t && code < 2) return { text: t } } catch { /* it didn't get that far */ }
    return { why: /ERROR - (.*)/.exec(out)?.[1] ?? out.trim().split('\n').at(-1) }
  }
}
