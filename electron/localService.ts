import { ApiError } from '@/api/ApiError'
import type { Backend } from '@/api/Backend'

/** One run of the back-end started by the application. */
export interface ServiceProcess {
  /** Resolves when it answers, rejects when it cannot be started. */
  ready: Promise<Backend>
  hasExited(): boolean
  /** Resolves once the process is gone and its files are free. */
  stop(): Promise<void>
}

export interface LocalService {
  backend: Backend
  /** Ends it for good: nothing starts it again. */
  stop(): Promise<void>
}

/**
 * A back-end that is started on the first request and started again if it stops. Requests
 * wait until it is ready, so the screens stay in "opening" meanwhile.
 */
export function createLocalService(launch: () => ServiceProcess): LocalService {
  let running: ServiceProcess | null = null
  let isClosed = false

  async function connect(): Promise<Backend> {
    if (isClosed) {
      throw unavailable()
    }
    if (!running || running.hasExited()) {
      running = launch()
    }
    const current = running
    try {
      return await current.ready
    } catch {
      void current.stop()
      if (running === current) {
        running = null
      }
      throw unavailable()
    }
  }

  function unavailable() {
    return new ApiError('Não foi possível iniciar o serviço local.', [], true)
  }

  return {
    backend: {
      listCopies: async (page, query, listing) =>
        (await connect()).listCopies(page, query, listing),
      summarizeSelection: async (query, filter) =>
        (await connect()).summarizeSelection(query, filter),
      listSelectionIds: async (query, filter, group) =>
        (await connect()).listSelectionIds(query, filter, group),
      getCopy: async (id) => (await connect()).getCopy(id),
      createCopy: async (request) => (await connect()).createCopy(request),
      updateCopy: async (id, request) => (await connect()).updateCopy(id, request),
      searchSeries: async (query) => (await connect()).searchSeries(query),
      listRemovals: async (search) => (await connect()).listRemovals(search),
      removeCopy: async (id, removal) => (await connect()).removeCopy(id, removal),
      restoreCopy: async (id) => (await connect()).restoreCopy(id),
      lendCopy: async (id, loan) => (await connect()).lendCopy(id, loan),
      returnCopy: async (id, request) => (await connect()).returnCopy(id, request),
      listLoans: async (search) => (await connect()).listLoans(search),
      listLoanHistory: async (search) => (await connect()).listLoanHistory(search),
      suggestRecipients: async (query) => (await connect()).suggestRecipients(query),
      suggestValues: async (field, query) => (await connect()).suggestValues(field, query),
      listCollections: async (search) => (await connect()).listCollections(search),
      getCollection: async (id) => (await connect()).getCollection(id),
      createCollection: async (request) => (await connect()).createCollection(request),
      updateCollection: async (id, request) => (await connect()).updateCollection(id, request),
      deleteCollection: async (id) => (await connect()).deleteCollection(id),
      addToCollection: async (id, copyIds) => (await connect()).addToCollection(id, copyIds),
      removeFromCollection: async (id, copyIds) =>
        (await connect()).removeFromCollection(id, copyIds),
      listShelves: async (page, size) => (await connect()).listShelves(page, size),
      getShelf: async (id) => (await connect()).getShelf(id),
      createShelf: async (request) => (await connect()).createShelf(request),
      updateShelf: async (id, request) => (await connect()).updateShelf(id, request),
      deleteShelf: async (id) => (await connect()).deleteShelf(id),
      addShelfRow: async (id) => (await connect()).addShelfRow(id),
      removeShelfRow: async (id, rowId) => (await connect()).removeShelfRow(id, rowId),
      placeInShelf: async (id, rowId, copyIds) =>
        (await connect()).placeInShelf(id, rowId, copyIds),
      takeOutOfShelf: async (id, copyIds) => (await connect()).takeOutOfShelf(id, copyIds),
      arrangeShelf: async (id, layout) => (await connect()).arrangeShelf(id, layout),
      organizeShelf: async (id) => (await connect()).organizeShelf(id),
      getCoverTones: async () => (await connect()).getCoverTones(),
      chooseCoverTones: async (selected) => (await connect()).chooseCoverTones(selected),
      applyCoverTones: async () => (await connect()).applyCoverTones(),
      listWishes: async (search) => (await connect()).listWishes(search),
      countWishes: async () => (await connect()).countWishes(),
      getWish: async (id) => (await connect()).getWish(id),
      createWish: async (request) => (await connect()).createWish(request),
      updateWish: async (id, request) => (await connect()).updateWish(id, request),
      deleteWish: async (id) => (await connect()).deleteWish(id),
      abandonWish: async (id) => (await connect()).abandonWish(id),
      resumeWish: async (id) => (await connect()).resumeWish(id),
      acquireWish: async (id, copy) => (await connect()).acquireWish(id, copy),
      searchCatalog: async (title) => (await connect()).searchCatalog(title),
      findInCatalog: async (isbn) => (await connect()).findInCatalog(isbn),
      getCover: async (id) => (await connect()).getCover(id),
      saveCover: async (id, image) => (await connect()).saveCover(id, image),
      removeCover: async (id) => (await connect()).removeCover(id),
      checkService: async () => (await connect()).checkService(),
    },
    async stop() {
      isClosed = true
      await running?.stop()
    },
  }
}
