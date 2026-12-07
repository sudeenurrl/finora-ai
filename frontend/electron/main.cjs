const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { openAccountDatabase } = require('./database.cjs')
const { registerAuthIpc } = require('./auth-ipc.cjs')

const devServerUrl = process.env.VITE_DEV_SERVER_URL
const builtFrontendPath = path.join(__dirname, '..', 'dist', 'index.html')
const builtFrontendUrl = pathToFileURL(builtFrontendPath).href
const preloadPath = path.join(__dirname, 'preload.cjs')
const hasSingleInstanceLock = app.requestSingleInstanceLock()
let accountDatabase
let unregisterAuthIpc
let mainWindow

function isAllowedNavigation(url) {
  if (devServerUrl) {
    return url === new URL(devServerUrl).href
  }

  return url === builtFrontendUrl
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#090a18',
    title: 'Finora AI',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  mainWindow.on('page-title-updated', (event) => {
    event.preventDefault()
  })
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!isAllowedNavigation(url)) {
      event.preventDefault()
    }
  })
  mainWindow.on('closed', () => {
    mainWindow = undefined
  })

  if (devServerUrl) {
    mainWindow.loadURL(devServerUrl)
  } else {
    mainWindow.loadFile(builtFrontendPath)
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
    unregisterAuthIpc = registerAuthIpc({
      ipcMain,
      database: accountDatabase,
      isTrustedSender: (event) =>
        Boolean(
          mainWindow &&
          event.sender === mainWindow.webContents &&
          event.senderFrame === mainWindow.webContents.mainFrame &&
          isAllowedNavigation(event.senderFrame.url),
        ),
    })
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
    if (unregisterAuthIpc) {
      unregisterAuthIpc()
      unregisterAuthIpc = undefined
    }
    if (accountDatabase) {
      accountDatabase.close()
      accountDatabase = undefined
    }
  })
}
