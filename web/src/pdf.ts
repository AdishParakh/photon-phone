import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
export { pdfjs }

interface Page { div: HTMLDivElement; canvas?: HTMLCanvasElement; text?: HTMLDivElement; links?: HTMLDivElement; w: number; h: number; gen: number; busy?: Promise<void> }

/** Shows the built PDF. New versions replace the old page by page, off screen first, so nothing flickers. */
export class PdfView {
  pages: Page[] = []
  zoom: number | 'fit' = 'fit'
  scale = 1
  private doc?: pdfjs.PDFDocumentProxy
  private gen = 0
  private obs: ResizeObserver
  private timer = 0
  onPoint?: (page: number, x: number, y: number) => void
  onScale?: (s: number) => void
  onPage?: (n: number, of: number) => void
  onRender?: (page: number) => void

  constructor(public el: HTMLElement, private margin = 32, private most = Infinity) {
    el.addEventListener('scroll', () => { this.soon(); this.report() }, { passive: true })
    el.addEventListener('dblclick', (e) => {
      const p = (e.target as HTMLElement).closest<HTMLElement>('.page')
      if (!p) return
      const r = p.getBoundingClientRect()
      this.onPoint?.(+p.dataset.n!, (e.clientX - r.left) / this.scale, (e.clientY - r.top) / this.scale)
    })
    el.addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); this.setZoom(this.scale * Math.exp(-e.deltaY / 300)) } }, { passive: false })
    let w = 0
    this.obs = new ResizeObserver(() => { if (el.clientWidth && Math.abs(el.clientWidth - w) > 1) { w = el.clientWidth; if (this.zoom === 'fit') this.layout() } })
    this.obs.observe(el)
  }
  private soon() { clearTimeout(this.timer); this.timer = window.setTimeout(() => void this.draw(), 40) }
  private report() {
    const mid = this.el.scrollTop + this.el.clientHeight / 3
    const i = this.pages.findIndex((p) => p.div.offsetTop + p.div.offsetHeight > mid)
    if (this.pages.length) this.onPage?.((i < 0 ? this.pages.length : i + 1), this.pages.length)
  }

  async load(url: string) {
    const res = await fetch(url)
    if (!res.ok) return false
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await res.arrayBuffer()), enableXfa: false }).promise
    const old = this.doc
    this.doc = doc
    this.gen++
    const sizes = await Promise.all(Array.from({ length: doc.numPages }, async (_, i) => { const v = (await doc.getPage(i + 1)).getViewport({ scale: 1 }); return [v.width, v.height] }))
    while (this.pages.length > doc.numPages) this.pages.pop()!.div.remove()
    sizes.forEach(([w, h], i) => {
      let p = this.pages[i]
      if (!p) {
        const div = document.createElement('div')
        div.className = 'page'; div.dataset.n = String(i + 1)
        this.el.append(div)
        p = this.pages[i] = { div, w, h, gen: 0 }
      }
      p.w = w; p.h = h
    })
    this.layout(false)
    await this.draw()
    void old?.loadingTask.destroy()
    this.report()
    return true
  }
  setZoom(z: number | 'fit') { this.zoom = z === 'fit' ? z : Math.min(5, Math.max(0.25, z)); this.layout() }
  private layout(redraw = true) {
    if (!this.pages.length) return
    const at = this.el.scrollTop / Math.max(1, this.el.scrollHeight)
    const before = this.scale
    this.scale = this.zoom === 'fit' ? Math.max(0.2, (this.el.clientWidth - this.margin) / Math.max(...this.pages.map((p) => p.w))) : this.zoom
    for (const p of this.pages) { p.div.style.width = `${p.w * this.scale}px`; p.div.style.height = `${p.h * this.scale}px` }
    if (before !== this.scale) { this.gen++; this.el.scrollTop = at * this.el.scrollHeight; this.onScale?.(this.scale) }
    if (redraw) this.soon()
  }
  private async draw() {
    const top = this.el.scrollTop, bottom = top + this.el.clientHeight
    const near = this.pages.map((p, i) => ({ p, i })).filter(({ p }) => p.div.offsetTop < bottom + 500 && p.div.offsetTop + p.div.offsetHeight > top - 500)
    const seen = (p: Page) => p.div.offsetTop < bottom && p.div.offsetTop + p.div.offsetHeight > top
    near.sort((a, b) => +seen(b.p) - +seen(a.p))
    for (const { p, i } of near) await this.paint(p, i)
    for (const p of this.pages) if (p.canvas && !near.some((n) => n.p === p)) { p.canvas.width = 0; p.canvas.remove(); p.text?.remove(); p.links?.remove(); p.canvas = p.text = p.links = undefined; p.gen = 0 }
  }
  private async paint(p: Page, i: number) {
    if (p.gen === this.gen || !this.doc) return
    if (p.busy) { await p.busy; if (p.gen === this.gen) return }
    const gen = this.gen, doc = this.doc
    p.busy = (async () => {
      const page = await doc.getPage(i + 1)
      const dpr = Math.min(3, window.devicePixelRatio || 1, Math.sqrt(this.most / (p.w * p.h)) / this.scale), v = page.getViewport({ scale: this.scale * dpr })
      const canvas = document.createElement('canvas')
      canvas.width = Math.floor(v.width); canvas.height = Math.floor(v.height)
      await page.render({ canvas, viewport: v }).promise
      if (gen !== this.gen) { canvas.width = 0; return }
      const old = p.canvas
      p.canvas = canvas
      if (old) { old.replaceWith(canvas); old.width = 0 } else p.div.prepend(canvas)
      p.gen = gen
      this.onRender?.(i + 1)
      const text = document.createElement('div')
      text.className = 'textLayer'
      text.style.setProperty('--total-scale-factor', String(this.scale)); text.style.setProperty('--scale-factor', String(this.scale))
      await new pdfjs.TextLayer({ textContentSource: page.streamTextContent(), container: text, viewport: page.getViewport({ scale: this.scale }) }).render()
      const links = await this.links(doc, page)
      if (gen === this.gen) { p.text?.remove(); p.links?.remove(); p.text = text; p.links = links; p.div.append(text, links) }
    })().catch(() => {}).finally(() => { p.busy = undefined })
    await p.busy
  }
  /** Places to press over the page's links. Web links open in the browser; the rest move around the document. */
  private async links(doc: pdfjs.PDFDocumentProxy, page: pdfjs.PDFPageProxy) {
    const box = document.createElement('div'), v = page.getViewport({ scale: 1 })
    box.className = 'links'
    for (const a of await page.getAnnotations().catch(() => [])) {
      const web = typeof a.url === 'string' && /^(https?|mailto):/i.test(a.url)
      if (a.subtype !== 'Link' || (!web && !a.dest)) continue
      const [x, y] = v.convertToViewportPoint(a.rect[0], a.rect[1]), [X, Y] = v.convertToViewportPoint(a.rect[2], a.rect[3]), l = document.createElement('a')
      Object.assign(l.style, { left: `${(Math.min(x, X) / v.width) * 100}%`, top: `${(Math.min(y, Y) / v.height) * 100}%`, width: `${(Math.abs(X - x) / v.width) * 100}%`, height: `${(Math.abs(Y - y) / v.height) * 100}%` })
      if (web) { l.href = a.url; l.target = '_blank'; l.rel = 'noopener noreferrer'; l.title = a.url; l.setAttribute('aria-label', a.url) }
      else { l.href = '#'; l.setAttribute('aria-label', 'Go to this part of the document'); l.onclick = (e) => { e.preventDefault(); if (!getSelection()?.toString()) void this.follow(doc, a.dest) } }
      box.append(l)
    }
    return box
  }
  private async follow(doc: pdfjs.PDFDocumentProxy, dest: string | any[]) {
    try {
      const d = typeof dest === 'string' ? await doc.getDestination(dest) : dest
      if (!d || doc !== this.doc) return
      const i = typeof d[0] === 'number' ? d[0] : await doc.getPageIndex(d[0]), p = this.pages[i], top = d[1]?.name === 'XYZ' ? d[3] : /^FitB?H$/.test(d[1]?.name) ? d[2] : null
      if (!p) return
      const y = typeof top === 'number' ? (await doc.getPage(i + 1)).getViewport({ scale: 1 }).convertToViewportPoint(0, top)[1] : 0
      this.el.scrollTo({ top: p.div.offsetTop + Math.max(0, y) * this.scale - 24 })
    } catch { /* a link to somewhere that isn't there */ }
  }
  /** Scroll a spot into view and, if asked, flash it. */
  reveal(r: { page: number; x: number; y: number; w: number; h: number }, flash = false, force = false) {
    const p = this.pages[r.page - 1]
    if (!p) return
    const y = p.div.offsetTop + r.y * this.scale, h = this.el.clientHeight
    if (force || y < this.el.scrollTop + 30 || y + Math.min(r.h * this.scale, h * 0.6) > this.el.scrollTop + h - 30) this.el.scrollTo({ top: y - h * 0.35, behavior: force || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    if (!flash) return
    const f = document.createElement('div')
    f.className = 'flash'
    Object.assign(f.style, { left: `${(r.x - 3) * this.scale}px`, top: `${(r.y - 2) * this.scale}px`, width: `${(r.w + 6) * this.scale}px`, height: `${(r.h + 4) * this.scale}px` })
    p.div.append(f)
    setTimeout(() => f.remove(), 1300)
  }
  destroy() { this.obs.disconnect(); clearTimeout(this.timer); void this.doc?.loadingTask.destroy(); this.el.replaceChildren() }
}
