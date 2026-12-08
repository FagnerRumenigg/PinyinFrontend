import { existsSync } from 'node:fs'
import { join } from 'node:path'

import { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, session } from 'electron'

import type { Backend } from '@/api/Backend'
import { createHttpBackend } from '@/api/httpBackend'
import { createHttpClient } from '@/api/httpClient'

import { apiVariables } from '../config/apiVariables'

import { backendChannel, CLOSE_CHANNEL } from './channels'
import { createHandlers, type Handlers } from './handlers'
import { launchBackend } from './launchBackend'
import { createLocalService, type LocalService } from './localService'

const ENV_FILE = join(__dirname, '../.env')
const PAGE = join(__dirname, '../dist/index.html')
const PRELOAD = join(__dirname, 'preload.cjs')

let window: BrowserWindow | null = null

/** Installed, the application runs its own back-end. */
function ownBackend(): LocalService {
  return createLocalService(() =>
    launchBackend({
      java: join(process.resourcesPath, 'runtime/bin/javaw.exe'),
      jar: join(process.resourcesPath, 'backend/pinyin.jar'),
      dataDirectory: app.getPath('userData'),
    }),
  )
}

/** In development, the back-end is started apart and described by the .env file. */
function externalBackend(): LocalService {
  if (existsSync(ENV_FILE)) {
    process.loadEnvFile(ENV_FILE)
  }
  const { url, token } = apiVariables(process.env)
  const http = createHttpClient(url, { Authorization: `Bearer ${token}` })
  return { backend: createHttpBackend(http), stop: () => {} }
}

function registerHandlers(backend: Backend) {
  const handlers = createHandlers(backend)

  for (const operation of Object.keys(handlers) as (keyof Handlers)[]) {
    ipcMain.handle(backendChannel(operation), (event, ...args) => {
      // Only the application page itself may ask for something
      if (event.senderFrame !== window?.webContents.mainFrame) {
        throw new Error('Origem não permitida.')
      }
      return handlers[operation](...args)
    })
  }
  ipcMain.on(CLOSE_CHANNEL, () => window?.close())
}

function openWindow() {
  window = new BrowserWindow({
    title: 'Biblioteca',
    width: 1280,
    height: 850,
    minWidth: 900,
    minHeight: 600,
    show: false,
    // Avoids a white flash before the page is painted
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#121016' : '#c4c4c1',
    webPreferences: {
      preload: PRELOAD,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  })
  window.once('ready-to-show', () => window?.show())
  window.on('closed', () => (window = null))

  // The window shows only the application: no other pages and no new windows
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => event.preventDefault())

  window.loadFile(PAGE)
}

async function start() {
  await app.whenReady()
  Menu.setApplicationMenu(null)
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, allow) =>
    allow(false),
  )
  try {
    const service = app.isPackaged ? ownBackend() : externalBackend()
    registerHandlers(service.backend)
    app.on('will-quit', () => service.stop())
  } catch (error) {
    dialog.showErrorBox('Biblioteca', (error as Error).message)
    app.quit()
    return
  }
  openWindow()
}

// Installed, data goes to a folder of its own, apart from the program and from development
if (app.isPackaged && !app.commandLine.hasSwitch('user-data-dir')) {
  app.setPath('userData', join(app.getPath('appData'), 'Biblioteca'))
}

// A second launch only brings the open window forward
if (app.requestSingleInstanceLock()) {
  app.on('second-instance', () => {
    window?.restore()
    window?.focus()
  })
  app.on('window-all-closed', () => app.quit())
  start()
} else {
  app.quit()
}
