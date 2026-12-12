import type { DesktopBridge, Reply } from '@/types/desktop'

import { ApiError } from './ApiError'
import type { Backend } from './Backend'

/** Reaches the back-end through the main process, which is the one that holds the token. */
export function createDesktopBackend(bridge: DesktopBridge): Backend {
  return {
    listCopies: async (page, query, listing) =>
      unwrap(await bridge.listCopies(page, query, plain(listing))),
    summarizeSelection: async (query, filter) =>
      unwrap(await bridge.summarizeSelection(query, plain(filter))),
    listSelectionIds: async (query, filter, group) =>
      unwrap(await bridge.listSelectionIds(query, plain(filter), plain(group))),
    getCopy: async (id) => unwrap(await bridge.getCopy(id)),
    createCopy: async (request) => unwrap(await bridge.createCopy(plain(request))),
    updateCopy: async (id, request) => unwrap(await bridge.updateCopy(id, plain(request))),
    searchSeries: async (query) => unwrap(await bridge.searchSeries(query)),
    listRemovals: async (search) => unwrap(await bridge.listRemovals(plain(search))),
    removeCopy: async (id, removal) => unwrap(await bridge.removeCopy(id, plain(removal))),
    restoreCopy: async (id) => unwrap(await bridge.restoreCopy(id)),
    lendCopy: async (id, loan) => unwrap(await bridge.lendCopy(id, plain(loan))),
    returnCopy: async (id, request) => unwrap(await bridge.returnCopy(id, plain(request))),
    listLoans: async (search) => unwrap(await bridge.listLoans(plain(search))),
    listLoanHistory: async (search) => unwrap(await bridge.listLoanHistory(plain(search))),
    suggestRecipients: async (query) => unwrap(await bridge.suggestRecipients(query)),
    suggestValues: async (field, query) => unwrap(await bridge.suggestValues(field, query)),
    listCollections: async (search) => unwrap(await bridge.listCollections(plain(search))),
    getCollection: async (id) => unwrap(await bridge.getCollection(id)),
    createCollection: async (request) => unwrap(await bridge.createCollection(plain(request))),
    updateCollection: async (id, request) =>
      unwrap(await bridge.updateCollection(id, plain(request))),
    deleteCollection: async (id) => unwrap(await bridge.deleteCollection(id)),
    addToCollection: async (id, copyIds) =>
      unwrap(await bridge.addToCollection(id, plain(copyIds))),
    removeFromCollection: async (id, copyIds) =>
      unwrap(await bridge.removeFromCollection(id, plain(copyIds))),
    listShelves: async (page, size) => unwrap(await bridge.listShelves(page, size)),
    getShelf: async (id) => unwrap(await bridge.getShelf(id)),
    createShelf: async (request) => unwrap(await bridge.createShelf(plain(request))),
    updateShelf: async (id, request) => unwrap(await bridge.updateShelf(id, plain(request))),
    deleteShelf: async (id) => unwrap(await bridge.deleteShelf(id)),
    addShelfRow: async (id) => unwrap(await bridge.addShelfRow(id)),
    removeShelfRow: async (id, rowId) => unwrap(await bridge.removeShelfRow(id, rowId)),
    placeInShelf: async (id, rowId, copyIds) =>
      unwrap(await bridge.placeInShelf(id, rowId, plain(copyIds))),
    takeOutOfShelf: async (id, copyIds) => unwrap(await bridge.takeOutOfShelf(id, plain(copyIds))),
    arrangeShelf: async (id, layout) => unwrap(await bridge.arrangeShelf(id, plain(layout))),
    organizeShelf: async (id) => unwrap(await bridge.organizeShelf(id)),
    getCoverTones: async () => unwrap(await bridge.getCoverTones()),
    chooseCoverTones: async (selected) => unwrap(await bridge.chooseCoverTones(plain(selected))),
    applyCoverTones: async () => unwrap(await bridge.applyCoverTones()),
    listWishes: async (search) => unwrap(await bridge.listWishes(plain(search))),
    countWishes: async () => unwrap(await bridge.countWishes()),
    getWish: async (id) => unwrap(await bridge.getWish(id)),
    createWish: async (request) => unwrap(await bridge.createWish(plain(request))),
    updateWish: async (id, request) => unwrap(await bridge.updateWish(id, plain(request))),
    deleteWish: async (id) => unwrap(await bridge.deleteWish(id)),
    abandonWish: async (id) => unwrap(await bridge.abandonWish(id)),
    resumeWish: async (id) => unwrap(await bridge.resumeWish(id)),
    acquireWish: async (id, copy) => unwrap(await bridge.acquireWish(id, plain(copy))),
    searchCatalog: async (title) => unwrap(await bridge.searchCatalog(title)),
    findInCatalog: async (isbn) => unwrap(await bridge.findInCatalog(isbn)),
    getCover: async (id) => unwrap(await bridge.getCover(id)),
    saveCover: async (id, image) => unwrap(await bridge.saveCover(id, plain(image))),
    removeCover: async (id) => unwrap(await bridge.removeCover(id)),
    checkService: async () => unwrap(await bridge.checkService()),
  }
}

/**
 * What comes from the screens may be reactive, and Electron cannot copy a reactive object to the
 * other process: it is turned into plain data first.
 */
function plain<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T)
}

function unwrap<T>(reply: Reply<T>): T {
  if (reply.ok) {
    return reply.data
  }
  const { message, fields, isUnavailable } = reply.error
  throw new ApiError(message, fields, isUnavailable)
}
