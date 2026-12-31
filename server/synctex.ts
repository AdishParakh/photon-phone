/**
 * Reads the .synctex map that TeX writes beside a PDF. It records which source line
 * produced each box on each page, which is how clicks and the live overlay find their place.
 */
export interface LineBox { x: number; y: number; w: number; h: number; items: { tag: number; line: number; x: number }[] }
export interface SyncMap { inputs: Map<number, string>; pages: Map<number, LineBox[]> }
export interface Rect { page: number; x: number; y: number; w: number; h: number; exact: boolean; col: { x: number; w: number }; leading: number; parts: { page: number; y: number; h: number; n: number }[] }

const BP = 72 / 72.27 / 65536 // TeX scaled points to PDF points

export function parseSynctex(text: string): SyncMap {
  const inputs = new Map<number, string>(), pages = new Map<number, LineBox[]>()
  let unit = 1, xo = 0, yo = 0, page = 0, lastV = 0
  let boxes: LineBox[] = []
  const stack: (LineBox | null)[] = []
  let pos = 0
  const n = text.length
  const re = /^.(\d+),(\d+)(?:,-?\d+)?:(-?\d+),(=|-?\d+)(?::(-?\d+),(-?\d+),(-?\d+))?/
  while (pos < n) {
    let end = text.indexOf('\n', pos)
    if (end < 0) end = n
    const c = text[pos]
    const line = text.slice(pos, end)
    pos = end + 1
    switch (c) {
      case 'I': { const m = /^Input:(\d+):(.*)$/.exec(line); if (m) inputs.set(+m[1], m[2]); break }
      case 'U': unit = +line.slice(5) || 1; break
      case 'X': if (line.startsWith('X Offset:')) xo = +line.slice(9) || 0; break
      case 'Y': if (line.startsWith('Y Offset:')) yo = +line.slice(9) || 0; break
      case '{': page = +line.slice(1); boxes = []; stack.length = 0; break
      case '}': pages.set(page, boxes.filter((b) => b.items.length && b.h > 0 && b.w > 0)); break
      case ']': case ')': stack.pop(); break
      case '[': case '(': case 'h': case 'v': case 'x': case 'k': case 'g': case '$': case 'r': {
        const m = re.exec(line)
        if (!m) break
        const v = m[4] === '=' ? lastV : +m[4]
        lastV = v
        const x = (+m[3] * unit + xo) * BP, y = (v * unit + yo) * BP
        if (c === '[') { stack.push(null); break }
        if (c === '(') {
          const H = +m[6] * unit * BP, D = +m[7] * unit * BP
          const box: LineBox = { x, y: y - H, w: +m[5] * unit * BP, h: H + D, items: [] }
          // A box nested directly in a line belongs to that line: keep its items there too.
          boxes.push(box)
          stack.push(box)
          break
        }
        for (let i = stack.length - 1; i >= 0 && stack[i]; i--) stack[i]!.items.push({ tag: +m[1], line: +m[2], x })
        break
      }
    }
  }
  return { inputs, pages }
}

const norm = (p: string) => p.replace(/\/\.\//g, '/')

export function tagsFor(map: SyncMap, file: string): Set<number> {
  const out = new Set<number>()
  for (const [tag, p] of map.inputs) if (norm(p) === file) out.add(tag)
  return out
}

/** Where on the page do source lines `from`..`to` land? Falls back to the nearest earlier line. */
const widths = new WeakMap<SyncMap, Map<number, number>>()

export function forward(map: SyncMap, file: string, from: number, to: number): Rect | undefined {
  const tags = tagsFor(map, file)
  if (!tags.size) return
  const find = (a: number, b: number) => {
    const hits: { page: number; box: LineBox; n: number }[] = []
    for (const [page, boxes] of map.pages) for (const box of boxes) {
      let k = 0
      for (const it of box.items) if (it.line >= a && it.line <= b && tags.has(it.tag)) k++
      if (k) hits.push({ page, box, n: k })
    }
    return hits
  }
  let hits = find(from, to), exact = true
  if (!hits.length) {
    exact = false
    let best = 0
    for (const boxes of map.pages.values()) for (const b of boxes) for (const it of b.items)
      if (it.line < from && it.line > best && tags.has(it.tag)) best = it.line
    if (!best) return
    hits = find(best, best)
  }
  // Headers and footers are tagged with whatever line TeX was on, so keep only the main cluster.
  hits.sort((a, b) => a.page - b.page || a.box.x - b.box.x || a.box.y - b.box.y)
  const clusters: { page: number; x: number; y: number; r: number; b: number; n: number }[] = []
  for (const { page, box, n } of hits) {
    const c = clusters.find((c) => c.page === page && box.x < c.r + 2 && box.x + box.w > c.x - 2 && box.y < c.b + 45 && box.y + box.h > c.y - 45)
    if (c) { c.x = Math.min(c.x, box.x); c.y = Math.min(c.y, box.y); c.r = Math.max(c.r, box.x + box.w); c.b = Math.max(c.b, box.y + box.h); c.n += n }
    else clusters.push({ page, x: box.x, y: box.y, r: box.x + box.w, b: box.y + box.h, n })
  }
  const c = clusters.reduce((a, b) => (b.n > a.n ? b : a))
  // A block can run over the end of a page or column. Page numbers and the like are too small to count as a piece of it.
  const all = clusters.reduce((a, x) => a + x.n, 0), parts = clusters.filter((x) => x === c || x.n >= Math.max(8, all * 0.05)).map((x) => ({ page: x.page, y: x.y, h: x.b - x.y, n: x.n }))
  // The text column this sits in: of the lines around it, the width used most across the whole document.
  // Counting only this page isn't enough, because a long table can have more rows than there are lines of text.
  const mid = (c.x + c.r) / 2, wide = (b: LineBox) => b.w > 90 && b.w < 1200
  let common = widths.get(map)
  if (!common) {
    widths.set(map, common = new Map())
    for (const boxes of map.pages.values()) for (const b of boxes) if (wide(b)) common.set(Math.round(b.w), (common.get(Math.round(b.w)) ?? 0) + 1)
  }
  const often = (b: LineBox) => common.get(Math.round(b.w)) ?? 0
  const lines = (map.pages.get(c.page) ?? []).filter((b) => wide(b) && b.x <= mid && b.x + b.w >= mid)
  const top = lines.reduce<LineBox | undefined>((a, b) => (!a || often(b) > often(a) ? b : a), undefined)
  const col = top ? { x: top.x, w: top.w } : { x: c.x, w: c.r - c.x }
  const same = lines.filter((b) => Math.abs(b.x - col.x) < 2 && Math.abs(b.w - col.w) < 2).map((b) => b.y + b.h).sort((a, b) => a - b)
  const gaps = same.slice(1).map((y, i) => y - same[i]).filter((g) => g > 7 && g < 40).sort((a, b) => a - b)
  return { page: c.page, x: c.x, y: c.y, w: c.r - c.x, h: c.b - c.y, exact, col, leading: gaps[gaps.length >> 1] ?? 13, parts }
}

export function inverse(map: SyncMap, page: number, x: number, y: number): { file: string; line: number } | undefined {
  let best: LineBox | undefined, score = Infinity
  for (const b of map.pages.get(page) ?? []) {
    const dx = Math.max(b.x - x, 0, x - b.x - b.w), dy = Math.max(b.y - y, 0, y - b.y - b.h)
    const s = Math.hypot(dx, dy) * 1e6 + b.w * b.h
    if (s < score) { score = s; best = b }
  }
  if (!best) return
  const it = best.items.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a))
  const file = map.inputs.get(it.tag)
  return file ? { file: norm(file), line: it.line } : undefined
}
