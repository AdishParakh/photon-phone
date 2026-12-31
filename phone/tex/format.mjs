// Makes pdflatex.fmt with the phone's own LaTeX, inside a browser window. Run pack.mjs before and after.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { open } from '../test/window.mjs'
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'photon-fmt-')), { page, errors, close } = await open(dir, '/lab.html')
await page.waitForFunction(() => window.format)
const r = await Promise.race([page.evaluate(() => window.format()), new Promise((ok) => setTimeout(async () => ok({ out: 'timed out ' + JSON.stringify(await page.evaluate(() => window.log)) }), 60000))])
console.log(r.code, (r.out ?? '').split('\n').filter((l, i, a) => i > a.length - 4 || a.slice(Math.max(0, i - 4), i + 1).some((x) => /^! |Warning/.test(x))).join('\n'), r.fmt?.length, errors)
if (r.code === 0 && r.fmt) fs.writeFileSync(path.join(import.meta.dirname, 'pdflatex.fmt'), Buffer.from(r.fmt, 'base64'))
await close(); fs.rmSync(dir, { recursive: true, force: true }); process.exit(r.fmt ? 0 : 1)
