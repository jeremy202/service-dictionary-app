// Service Guide for Windows: opens the app's built web files in its own window.
// Files are served from the app:// scheme (a secure origin, so search, copy and the
// offline data all work as on the phone). Nothing is loaded from the internet.
const { app, BrowserWindow, protocol, net, shell, Menu } = require('electron')
const path = require('path')
const { pathToFileURL } = require('url')
const fs = require('fs')

const ROOT = path.join(__dirname, 'app')

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
])

function serve(request) {
  const url = new URL(request.url)
  let p = decodeURIComponent(url.pathname)
  let file = path.normalize(path.join(ROOT, p))
  if (!file.startsWith(ROOT)) return new Response('Not found', { status: 404 })
  // Single-page app: unknown paths open index.html
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(ROOT, 'index.html')
  return net.fetch(pathToFileURL(file).toString())
}

function createWindow() {
  const win = new BrowserWindow({
    width: 480,
    height: 880,
    minWidth: 360,
    minHeight: 560,
    title: 'Service Guide',
    backgroundColor: '#f6f2ea',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'app', 'icon-512.png'),
    webPreferences: { contextIsolation: true, sandbox: true, spellcheck: false },
  })
  Menu.setApplicationMenu(null)
  // Links to other websites open in the normal browser; the app window never leaves the app
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app://')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url) }
  })
  win.loadURL('app://local/index.html')
}

app.whenReady().then(() => {
  protocol.handle('app', serve)
  createWindow()
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
})
app.on('window-all-closed', () => app.quit())
