const { app, BrowserWindow } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { openAccountDatabase } = require('./database.cjs')

const devServerUrl = process.env.VITE_DEV_SERVER_URL
const builtFrontendPath = path.join(__dirname, '..', 'dist', 'index.html')
const builtFrontendUrl = pathToFileURL(builtFrontendPath).href
const hasSingleInstanceLock = app.requestSingleInstanceLock()
let accountDatabase

function isAllowedNavigation(url) {
  if (devServerUrl) {
    return url === new URL(devServerUrl).href
  }

  return url === builtFrontendUrl
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#090a18',
    title: 'Finora AI',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  window.on('page-title-updated', (event) => {
    event.preventDefault()
  })
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event, url) => {
    if (!isAllowedNavigation(url)) {
      event.preventDefault()
    }
  })

  if (devServerUrl) {
    window.loadURL(devServerUrl)
  } else {
    window.loadFile(builtFrontendPath)
  }
}

if (!hasSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows()
    if (window) {
      if (window.isMinimized()) {
        window.restore()
      }
      window.focus()
    }
  })

  app.whenReady().then(() => {
    accountDatabase = openAccountDatabase(
      path.join(app.getPath('userData'), 'finora.sqlite'),
    )
    createWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow()
      }
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit()
    }
  })

  app.on('before-quit', () => {
    if (accountDatabase) {
      accountDatabase.close()
      accountDatabase = undefined
    }
  })
}
