import { contextBridge, ipcRenderer } from 'electron'

import type { Backend } from '@/api/Backend'
import type { DesktopBridge } from '@/types/desktop'

import { backendChannel, CLOSE_CHANNEL } from './channels'

function invoke(operation: keyof Backend) {
  return (...args: unknown[]) => ipcRenderer.invoke(backendChannel(operation), ...args)
}

// Only these named operations are exposed, never ipcRenderer itself
const bridge: DesktopBridge = {
  listCopies: invoke('listCopies'),
  getCopy: invoke('getCopy'),
  createCopy: invoke('createCopy'),
  updateCopy: invoke('updateCopy'),
  searchSeries: invoke('searchSeries'),
  checkService: invoke('checkService'),
  close: () => ipcRenderer.send(CLOSE_CHANNEL),
}

contextBridge.exposeInMainWorld('biblioteca', bridge)
