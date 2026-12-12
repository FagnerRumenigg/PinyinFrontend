import { contextBridge, ipcRenderer } from 'electron'

import type { Backend } from '@/api/Backend'
import type { DesktopBridge } from '@/types/desktop'
import type { UpdatesBridge, UpdateState } from '@/types/updates'

import { backendChannel, CLOSE_CHANNEL, OPEN_LINK_CHANNEL, UPDATE_CHANNELS } from './channels'

function invoke(operation: keyof Backend) {
  return (...args: unknown[]) => ipcRenderer.invoke(backendChannel(operation), ...args)
}

const updates: UpdatesBridge = {
  getSnapshot: () => ipcRenderer.invoke(UPDATE_CHANNELS.getSnapshot),
  check: () => ipcRenderer.invoke(UPDATE_CHANNELS.check),
  download: () => ipcRenderer.invoke(UPDATE_CHANNELS.download),
  install: () => ipcRenderer.invoke(UPDATE_CHANNELS.install),
  onChange(listener) {
    const forward = (_event: unknown, state: UpdateState) => listener(state)
    ipcRenderer.on(UPDATE_CHANNELS.changed, forward)
    return () => ipcRenderer.off(UPDATE_CHANNELS.changed, forward)
  },
}

// Only these named operations are exposed, never ipcRenderer itself
const bridge: DesktopBridge = {
  listCopies: invoke('listCopies'),
  summarizeSelection: invoke('summarizeSelection'),
  listSelectionIds: invoke('listSelectionIds'),
  getCopy: invoke('getCopy'),
  createCopy: invoke('createCopy'),
  updateCopy: invoke('updateCopy'),
  searchSeries: invoke('searchSeries'),
  listRemovals: invoke('listRemovals'),
  removeCopy: invoke('removeCopy'),
  restoreCopy: invoke('restoreCopy'),
  lendCopy: invoke('lendCopy'),
  returnCopy: invoke('returnCopy'),
  listLoans: invoke('listLoans'),
  listLoanHistory: invoke('listLoanHistory'),
  suggestRecipients: invoke('suggestRecipients'),
  suggestValues: invoke('suggestValues'),
  listCollections: invoke('listCollections'),
  getCollection: invoke('getCollection'),
  createCollection: invoke('createCollection'),
  updateCollection: invoke('updateCollection'),
  deleteCollection: invoke('deleteCollection'),
  addToCollection: invoke('addToCollection'),
  removeFromCollection: invoke('removeFromCollection'),
  listShelves: invoke('listShelves'),
  getShelf: invoke('getShelf'),
  createShelf: invoke('createShelf'),
  updateShelf: invoke('updateShelf'),
  deleteShelf: invoke('deleteShelf'),
  addShelfRow: invoke('addShelfRow'),
  removeShelfRow: invoke('removeShelfRow'),
  placeInShelf: invoke('placeInShelf'),
  takeOutOfShelf: invoke('takeOutOfShelf'),
  arrangeShelf: invoke('arrangeShelf'),
  organizeShelf: invoke('organizeShelf'),
  getCoverTones: invoke('getCoverTones'),
  chooseCoverTones: invoke('chooseCoverTones'),
  applyCoverTones: invoke('applyCoverTones'),
  listWishes: invoke('listWishes'),
  countWishes: invoke('countWishes'),
  getWish: invoke('getWish'),
  createWish: invoke('createWish'),
  updateWish: invoke('updateWish'),
  deleteWish: invoke('deleteWish'),
  abandonWish: invoke('abandonWish'),
  resumeWish: invoke('resumeWish'),
  acquireWish: invoke('acquireWish'),
  searchCatalog: invoke('searchCatalog'),
  findInCatalog: invoke('findInCatalog'),
  getCover: invoke('getCover'),
  saveCover: invoke('saveCover'),
  removeCover: invoke('removeCover'),
  checkService: invoke('checkService'),
  close: () => ipcRenderer.send(CLOSE_CHANNEL),
  openLink: (url) => ipcRenderer.send(OPEN_LINK_CHANNEL, url),
  updates,
}

contextBridge.exposeInMainWorld('biblioteca', bridge)
