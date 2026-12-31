// Opens the phone app in a phone-sized browser window for scripted checks. The page is sandboxed: no Node, no files.
import { _electron } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'
import { createServer } from 'vite'
export async function open(dir, page_ = '/', { width = 390, height = 760, port = 5290 } = {}) {
  fs.mkdirSync(dir, { recursive: true })
  const server = await createServer({ configFile: path.join(import.meta.dirname, '../vite.config.ts'), server: { port, strictPort: true, host: '127.0.0.1' }, logLevel: 'error' })
  await server.listen()
  fs.writeFileSync(path.join(dir, 'main.cjs'), `const { app, BrowserWindow } = require('electron')
app.setPath('userData', ${JSON.stringify(path.join(dir, 'profile'))})
app.dock?.hide()
app.whenReady().then(() => new BrowserWindow({ width: ${width}, height: ${height}, useContentSize: true, show: false, webPreferences: { backgroundThrottling: false, sandbox: true, contextIsolation: true, nodeIntegration: false } }).loadURL('http://127.0.0.1:${port}${page_}'))`)
  const app = await _electron.launch({ args: [path.join(dir, 'main.cjs')], cwd: path.join(import.meta.dirname, '../..') })
  const page = await app.firstWindow(), errors = []
  page.on('pageerror', (e) => errors.push('page: ' + e.message.slice(0, 400)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 400)) })
  return { app, page, errors, close: async () => { await app.close(); await server.close() } }
}
