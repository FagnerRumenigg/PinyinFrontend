import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { Worker } from 'node:worker_threads'

import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  type IpcMainInvokeEvent,
  Menu,
  nativeTheme,
  session,
  shell,
} from 'electron'

import type { Backend } from '@/api/Backend'
import { createHttpBackend } from '@/api/httpBackend'
import { createHttpClient } from '@/api/httpClient'

import { apiVariables } from '../config/apiVariables'

import {
  backendChannel,
  CLOSE_CHANNEL,
  OPEN_LINK_CHANNEL,
  READ_PHOTO_TEXT_CHANNEL,
  UPDATE_CHANNELS,
} from './channels'
import { createHandlers, type Handlers } from './handlers'
import { rememberVersion } from './lastVersion'
import { launchBackend } from './launchBackend'
import { openWebLink } from './links'
import { createPhotoTextHandler } from './photoTextHandler'
import { PhotoTextReader } from './photoText/reader'
import { createLocalService, type LocalService } from './localService'
import { createReleasesSource } from './releasesSource'
import { createUpdates, type Updates } from './updates'

const ENV_FILE = join(__dirname, '../.env')
const PAGE = join(__dirname, '../dist/index.html')
const PRELOAD = join(__dirname, 'preload.cjs')
const PHOTO_WORKER = join(__dirname, 'photoWorker.cjs')

let window: BrowserWindow | null = null

/** The models and the runtime that read text: beside the program when installed, built apart in development. */
function ocrDirectory(): string {
  return app.isPackaged ? join(process.resourcesPath, 'ocr') : join(__dirname, '../build/ocr')
}

function registerPhotoText() {
  const reader = new PhotoTextReader(
    () => new Worker(PHOTO_WORKER, { workerData: { ocrDirectory: ocrDirectory() } }),
  )
  handleFromPage(READ_PHOTO_TEXT_CHANNEL, createPhotoTextHandler(reader))
  app.on('will-quit', () => void reader.stop())
}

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
  return { backend: createHttpBackend(http), stop: async () => {} }
}

/** Only the application page itself may ask for something */
function handleFromPage(channel: string, answer: (...args: unknown[]) => unknown) {
  ipcMain.handle(channel, (event: IpcMainInvokeEvent, ...args) => {
    if (event.senderFrame !== window?.webContents.mainFrame) {
      throw new Error('Origem não permitida.')
    }
    return answer(...args)
  })
}

function registerHandlers(backend: Backend) {
  const handlers = createHandlers(backend)

  for (const operation of Object.keys(handlers) as (keyof Handlers)[]) {
    handleFromPage(backendChannel(operation), handlers[operation])
  }
  ipcMain.on(CLOSE_CHANNEL, () => window?.close())
  ipcMain.on(OPEN_LINK_CHANNEL, (event, url: unknown) => {
    if (event.senderFrame === window?.webContents.mainFrame) {
      openWebLink(url, (address) => shell.openExternal(address))
    }
  })
}

/** In development there is nothing to update. */
function ownUpdates(service: LocalService): Updates | null {
  if (!app.isPackaged) {
    return null
  }
  return createUpdates(createReleasesSource(), {
    currentVersion: app.getVersion(),
    previousVersion: rememberVersion(app.getPath('userData'), app.getVersion()),
    beforeInstall: () => service.stop(),
    onChange: (state) => window?.webContents.send(UPDATE_CHANNELS.changed, state),
  })
}

function registerUpdateHandlers(updates: Updates | null) {
  handleFromPage(UPDATE_CHANNELS.getSnapshot, () => ({
    version: app.getVersion(),
    isSupported: updates !== null,
    state: updates?.current() ?? { status: 'idle' },
  }))
  handleFromPage(UPDATE_CHANNELS.check, () => updates?.check())
  handleFromPage(UPDATE_CHANNELS.download, () => updates?.download())
  handleFromPage(UPDATE_CHANNELS.install, () => updates?.install())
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
  let updates: Updates | null = null
  try {
    const service = app.isPackaged ? ownBackend() : externalBackend()
    registerHandlers(service.backend)
    registerPhotoText()
    app.on('will-quit', () => service.stop())
    updates = ownUpdates(service)
    registerUpdateHandlers(updates)
  } catch (error) {
    dialog.showErrorBox('Biblioteca', (error as Error).message)
    app.quit()
    return
  }
  openWindow()
  updates?.checkQuietly()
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
