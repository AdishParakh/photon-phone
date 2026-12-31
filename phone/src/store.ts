import type { Files } from './engine'

// Everything a person writes is kept on the phone, in the browser's own database.
export interface Doc { id: string; name: string; root: string; made: number; changed: number; cover?: string; words?: number }
let opening: Promise<IDBDatabase> | undefined
const db = () => (opening ??= new Promise((ok, no) => {
  const r = indexedDB.open('photon', 1)
  r.onupgradeneeded = () => { r.result.createObjectStore('docs', { keyPath: 'id' }); r.result.createObjectStore('files'); r.result.createObjectStore('pdfs') }
  r.onsuccess = () => { r.result.onclose = () => { opening = undefined }; ok(r.result) }
  r.onerror = () => { opening = undefined; no(r.error) }
}))
const run = async <T>(names: string[], mode: IDBTransactionMode, f: (s: (n: string) => IDBObjectStore) => IDBRequest<T> | void): Promise<T> => {
  const t = (await db()).transaction(names, mode), r = f((n) => t.objectStore(n))
  return new Promise((ok, no) => { t.oncomplete = () => ok(r ? r.result : (undefined as T)); t.onerror = t.onabort = () => no(t.error ?? new Error('This phone couldn’t save that. It may be out of space.')) })
}
const all = (id: string) => IDBKeyRange.bound([id], [id, []])

export const listDocs = async () => (await run<Doc[]>(['docs'], 'readonly', (s) => s('docs').getAll())).sort((a, b) => b.changed - a.changed)
export const readDoc = (id: string) => run<Doc | undefined>(['docs'], 'readonly', (s) => s('docs').get(id))
export async function readFiles(id: string): Promise<Files> {
  const keys = await run<IDBValidKey[]>(['files'], 'readonly', (s) => s('files').getAllKeys(all(id))), vals = await run<(string | Uint8Array)[]>(['files'], 'readonly', (s) => s('files').getAll(all(id)))
  return Object.fromEntries(keys.map((k, i) => [(k as string[])[1], vals[i]]))
}
/** Save a document's details and the files that changed, all together or not at all. */
export const save = (d: Doc, put: Files = {}, drop: string[] = []) => run<void>(['docs', 'files'], 'readwrite', (s) => {
  s('docs').put(d)
  for (const [p, v] of Object.entries(put)) s('files').put(v, [d.id, p])
  for (const p of drop) s('files').delete([d.id, p])
})
export const saveDetails = async (id: string, more: Partial<Doc>) => { const d = await readDoc(id); if (d) await run<void>(['docs'], 'readwrite', (s) => { s('docs').put({ ...d, ...more }) }) }
export const remove = (id: string) => run<void>(['docs', 'files', 'pdfs'], 'readwrite', (s) => { s('docs').delete(id); s('files').delete(all(id)); s('pdfs').delete(id) })
export const readPdf = (id: string) => run<Uint8Array | undefined>(['pdfs'], 'readonly', (s) => s('pdfs').get(id))
export const savePdf = (id: string, pdf: Uint8Array) => run<void>(['pdfs'], 'readwrite', (s) => { s('pdfs').put(pdf, id) })
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(36).padStart(2, '0')).join('')
