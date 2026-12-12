import { ApiError } from '@/api/ApiError'
import type { Backend } from '@/api/Backend'
import type { Reply } from '@/types/desktop'

import {
  collectionRequest,
  collectionSearch,
  colors,
  copyRequest,
  coverImage,
  id,
  ids,
  listing,
  loanHistorySearch,
  loanRequest,
  openLoanSearch,
  pageNumber,
  removalRequest,
  removalSearch,
  returnRequest,
  shelfLayout,
  shelfRequest,
  suggestionField,
  text,
  wishRequest,
  wishSearch,
  selectionFilter,
  chosenGroup,
} from './validation'

export type Handlers = {
  [Operation in keyof Backend]: (...args: unknown[]) => Promise<Reply<unknown>>
}

/** What the main process does for each message, never trusting what comes from the window. */
export function createHandlers(backend: Backend): Handlers {
  return {
    listCopies: replying(([page, query, options]) =>
      backend.listCopies(pageNumber(page), text(query), listing(options)),
    ),
    summarizeSelection: replying(([query, filter]) =>
      backend.summarizeSelection(text(query), selectionFilter(filter)),
    ),
    listSelectionIds: replying(([query, filter, group]) =>
      backend.listSelectionIds(text(query), selectionFilter(filter), chosenGroup(group)),
    ),
    getCopy: replying(([copyId]) => backend.getCopy(id(copyId))),
    createCopy: replying(([request]) => backend.createCopy(copyRequest(request))),
    updateCopy: replying(([copyId, request]) =>
      backend.updateCopy(id(copyId), copyRequest(request)),
    ),
    searchSeries: replying(([query]) => backend.searchSeries(text(query))),
    listRemovals: replying(([search]) => backend.listRemovals(removalSearch(search))),
    removeCopy: replying(([copyId, removal]) =>
      backend.removeCopy(id(copyId), removalRequest(removal)),
    ),
    restoreCopy: replying(([copyId]) => backend.restoreCopy(id(copyId))),
    lendCopy: replying(([copyId, loan]) => backend.lendCopy(id(copyId), loanRequest(loan))),
    returnCopy: replying(([copyId, request]) =>
      backend.returnCopy(id(copyId), returnRequest(request)),
    ),
    listLoans: replying(([search]) => backend.listLoans(openLoanSearch(search))),
    listLoanHistory: replying(([search]) => backend.listLoanHistory(loanHistorySearch(search))),
    suggestRecipients: replying(([query]) => backend.suggestRecipients(text(query))),
    suggestValues: replying(([field, query]) =>
      backend.suggestValues(suggestionField(field), text(query)),
    ),
    listCollections: replying(([search]) => backend.listCollections(collectionSearch(search))),
    getCollection: replying(([collectionId]) => backend.getCollection(id(collectionId))),
    createCollection: replying(([request]) => backend.createCollection(collectionRequest(request))),
    updateCollection: replying(([collectionId, request]) =>
      backend.updateCollection(id(collectionId), collectionRequest(request)),
    ),
    deleteCollection: replying(([collectionId]) => backend.deleteCollection(id(collectionId))),
    addToCollection: replying(([collectionId, copyIds]) =>
      backend.addToCollection(id(collectionId), ids(copyIds)),
    ),
    removeFromCollection: replying(([collectionId, copyIds]) =>
      backend.removeFromCollection(id(collectionId), ids(copyIds)),
    ),
    listShelves: replying(([page, size]) => backend.listShelves(pageNumber(page), id(size))),
    getShelf: replying(([shelfId]) => backend.getShelf(id(shelfId))),
    createShelf: replying(([request]) => backend.createShelf(shelfRequest(request))),
    updateShelf: replying(([shelfId, request]) =>
      backend.updateShelf(id(shelfId), shelfRequest(request)),
    ),
    deleteShelf: replying(([shelfId]) => backend.deleteShelf(id(shelfId))),
    addShelfRow: replying(([shelfId]) => backend.addShelfRow(id(shelfId))),
    removeShelfRow: replying(([shelfId, rowId]) => backend.removeShelfRow(id(shelfId), id(rowId))),
    placeInShelf: replying(([shelfId, rowId, copyIds]) =>
      backend.placeInShelf(id(shelfId), id(rowId), ids(copyIds)),
    ),
    arrangeShelf: replying(([shelfId, layout]) =>
      backend.arrangeShelf(id(shelfId), shelfLayout(layout)),
    ),
    organizeShelf: replying(([shelfId]) => backend.organizeShelf(id(shelfId))),
    getCoverTones: replying(() => backend.getCoverTones()),
    chooseCoverTones: replying(([selected]) => backend.chooseCoverTones(colors(selected))),
    applyCoverTones: replying(() => backend.applyCoverTones()),
    takeOutOfShelf: replying(([shelfId, copyIds]) =>
      backend.takeOutOfShelf(id(shelfId), ids(copyIds)),
    ),
    listWishes: replying(([search]) => backend.listWishes(wishSearch(search))),
    countWishes: replying(() => backend.countWishes()),
    getWish: replying(([wishId]) => backend.getWish(id(wishId))),
    createWish: replying(([request]) => backend.createWish(wishRequest(request))),
    updateWish: replying(([wishId, request]) =>
      backend.updateWish(id(wishId), wishRequest(request)),
    ),
    deleteWish: replying(([wishId]) => backend.deleteWish(id(wishId))),
    abandonWish: replying(([wishId]) => backend.abandonWish(id(wishId))),
    resumeWish: replying(([wishId]) => backend.resumeWish(id(wishId))),
    acquireWish: replying(([wishId, copy]) => backend.acquireWish(id(wishId), copyRequest(copy))),
    searchCatalog: replying(([title]) => backend.searchCatalog(text(title))),
    findInCatalog: replying(([isbn]) => backend.findInCatalog(text(isbn))),
    getCover: replying(([copyId]) => backend.getCover(id(copyId))),
    saveCover: replying(([copyId, image]) => backend.saveCover(id(copyId), coverImage(image))),
    removeCover: replying(([copyId]) => backend.removeCover(id(copyId))),
    checkService: replying(() => backend.checkService()),
  }
}

function replying(run: (args: unknown[]) => Promise<unknown>) {
  return async (...args: unknown[]): Promise<Reply<unknown>> => {
    try {
      return { ok: true, data: await run(args) }
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
      const { message, fields, isUnavailable } = error
      return { ok: false, error: { message, fields, isUnavailable } }
    }
  }
}
