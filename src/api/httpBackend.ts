import type { Appearance } from '@/types/appearance'
import type { CatalogEdition, CoverImage } from '@/types/catalog'
import type { Collection, CollectionPage } from '@/types/collection'
import type { ShelfDetail, ShelfPage } from '@/types/shelf'
import type { ChosenGroup, Copy, CopyPage, SelectionFilter, SelectionSummary } from '@/types/copy'
import type { Loan, LoanedCopyPage } from '@/types/loan'
import type { RegistryKey, RegistryEntries, RegistryKind, RegistryPage } from '@/types/registry'
import type { Removal, RemovedCopyPage } from '@/types/removal'
import type { CoverTones, CustomTone, CustomTonePage } from '@/types/coverTones'
import type { Series, SeriesRegistration } from '@/types/series'
import type { Wish, WishCounts, WishPage } from '@/types/wish'

import { ApiError } from './ApiError'
import type { Backend } from './Backend'
import type { HttpClient } from './httpClient'

const STARTUP_TIMEOUT_MS = 10_000

const REGISTRY_PATHS: Record<RegistryKind, string> = {
  series: '/series/registry',
  authors: '/authors',
  people: '/people',
}

/**
 * The REST contract of the back-end. The startup timeout is how long the check made on opening
 * waits for an answer.
 */
function registryQuery({ name, editionName }: RegistryKey): URLSearchParams {
  const query = new URLSearchParams({ name })
  if (editionName) {
    query.set('editionName', editionName)
  }
  return query
}

export function createHttpBackend(
  http: HttpClient,
  startupTimeoutMs = STARTUP_TIMEOUT_MS,
): Backend {
  return {
    listCopies(page, query, listing) {
      const params = new URLSearchParams({ page: String(page) })
      if (query.trim()) {
        params.set('query', query.trim())
      }
      if (listing) {
        params.set('sort', listing.sort)
        params.set('size', String(listing.size))
        const { collectionId, excludedCollectionId, searchAuthors, lent, unplaced } = listing
        for (const [name, value] of Object.entries({
          collectionId,
          excludedCollectionId,
          searchAuthors,
          lent,
          unplaced,
        })) {
          // "false" is a filter too
          if (value !== undefined) {
            params.set(name, String(value))
          }
        }
      }
      return http.getJson<CopyPage>(`/copies?${params}`)
    },
    summarizeSelection: (query, filter) =>
      http.getJson<SelectionSummary>(`/copies/selection?${selectionParams(query, filter)}`),
    listSelectionIds: (query, filter, group) =>
      http.getJson<number[]>(`/copies/selection/ids?${selectionParams(query, filter, group)}`),
    getCopy: (id) => http.getJson<Copy>(`/copies/${id}`),
    searchCatalog: (title) =>
      http.getJson<CatalogEdition[]>(`/catalog/search?${new URLSearchParams({ title })}`),
    async findInCatalog(isbn) {
      try {
        return await http.getJson<CatalogEdition>(`/catalog/isbn/${encodeURIComponent(isbn)}`)
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          return null
        }
        throw error
      }
    },
    getCover: async (id) => (await http.getFile(`/copies/${id}/cover`)) as CoverImage,
    saveCover: (id, image) => http.putFile(`/copies/${id}/cover`, image.contentType, image.data),
    removeCover: (id) => http.delete(`/copies/${id}/cover`),
    createCopy: (request) => http.postJson<Copy>('/copies', request),
    updateCopy: (id, request) => http.putJson<Copy>(`/copies/${id}`, request),
    deleteCopies: (copyIds) => http.post('/copies/deletion', { copyIds }),
    registerSeries: (request) => http.postJson<SeriesRegistration>('/series/copies', request),
    searchSeries: (query) =>
      http.getJson<Series[]>(`/series?${new URLSearchParams({ query: query.trim() })}`),
    listRegistry<Kind extends RegistryKind>(
      kind: Kind,
      { page, query, size }: { page: number; query: string; size: number },
    ) {
      const params = new URLSearchParams({ page: String(page), size: String(size) })
      if (query.trim()) {
        params.set('query', query.trim())
      }
      return http.getJson<RegistryPage<RegistryEntries[Kind]>>(`${REGISTRY_PATHS[kind]}?${params}`)
    },
    changeRegistryEntry: (kind, entry, change) =>
      http.put(`${REGISTRY_PATHS[kind]}?${registryQuery(entry)}`, change),
    deleteRegistryEntry: (kind, entry) =>
      http.delete(`${REGISTRY_PATHS[kind]}?${registryQuery(entry)}`),
    listRemovals({ page, query, reason, sort, size }) {
      const params = new URLSearchParams({ page: String(page), sort, size: String(size) })
      if (query.trim()) {
        params.set('query', query.trim())
      }
      if (reason) {
        params.set('reason', reason)
      }
      return http.getJson<RemovedCopyPage>(`/removals?${params}`)
    },
    removeCopy: (id, removal) => http.postJson<Removal>(`/copies/${id}/removal`, removal),
    restoreCopy: (id) => http.delete(`/copies/${id}/removal`),
    lendCopy: (id, loan) => http.postJson<Loan>(`/copies/${id}/loan`, loan),
    returnCopy: (id, request) => http.postJson<Loan>(`/copies/${id}/loan/return`, request),
    listLoans: ({ page, query, status, size }) =>
      http.getJson<LoanedCopyPage>(`/loans?${loanParams(page, query, size, { status })}`),
    listLoanHistory: ({ page, query, outcome, size }) =>
      http.getJson<LoanedCopyPage>(`/loans/history?${loanParams(page, query, size, { outcome })}`),
    suggestRecipients: (query) =>
      http.getJson<string[]>(`/loans/recipients?${new URLSearchParams({ query: query.trim() })}`),
    suggestValues: (field, query) =>
      http.getJson<string[]>(`/suggestions?${new URLSearchParams({ field, query: query.trim() })}`),
    listCollections: ({ query = '', sort = 'NAME', ids, page = 0, size }) => {
      const params = new URLSearchParams({ sort, page: String(page) })
      if (query.trim()) {
        params.set('query', query.trim())
      }
      if (ids) {
        params.set('ids', ids.join(','))
      }
      if (size) {
        params.set('size', String(size))
      }
      return http.getJson<CollectionPage>(`/collections?${params}`)
    },
    getCollection: (id) => http.getJson<Collection>(`/collections/${id}`),
    createCollection: (request) => http.postJson<Collection>('/collections', request),
    updateCollection: (id, request) => http.putJson<Collection>(`/collections/${id}`, request),
    deleteCollection: (id) => http.delete(`/collections/${id}`),
    addToCollection: (id, copyIds) =>
      http.postJson<Collection>(`/collections/${id}/copies`, { copyIds }),
    moveInCollection: (id, copyId, position) =>
      http.put(`/collections/${id}/copies/${copyId}/position`, { position }),
    removeFromCollection: (id, copyIds) =>
      http.postJson<Collection>(`/collections/${id}/copies/removal`, { copyIds }),
    listShelves: (page, size) => http.getJson<ShelfPage>(`/shelves?page=${page}&size=${size}`),
    getShelf: (id) => http.getJson<ShelfDetail>(`/shelves/${id}`),
    createShelf: (request) => http.postJson<ShelfDetail>('/shelves', request),
    updateShelf: (id, request) => http.putJson<ShelfDetail>(`/shelves/${id}`, request),
    deleteShelf: (id) => http.delete(`/shelves/${id}`),
    addShelfRow: (id) => http.postJson<ShelfDetail>(`/shelves/${id}/rows`, {}),
    renameShelfRow: (id, rowId, name) =>
      http.putJson<ShelfDetail>(`/shelves/${id}/rows/${rowId}`, { name }),
    removeShelfRow: (id, rowId) => http.delete(`/shelves/${id}/rows/${rowId}`),
    placeInShelf: (id, rowId, copyIds) =>
      http.postJson<ShelfDetail>(`/shelves/${id}/rows/${rowId}/copies`, { copyIds }),
    takeOutOfShelf: (id, copyIds) =>
      http.postJson<ShelfDetail>(`/shelves/${id}/copies/removal`, { copyIds }),
    arrangeShelf: (id, layout) => http.putJson<ShelfDetail>(`/shelves/${id}/layout`, layout),
    organizeShelf: (id) => http.postJson<ShelfDetail>(`/shelves/${id}/organization`, {}),
    getCoverTones: () => http.getJson<CoverTones>('/cover-tones'),
    chooseCoverTones: (selected) => http.putJson<CoverTones>('/cover-tones', { selected }),
    applyCoverTones: () => http.post('/cover-tones/application'),
    getCustomTones: (page, size) =>
      http.getJson<CustomTonePage>(`/cover-tones/saved?page=${page}&size=${size}`),
    saveCustomTone: (color) => http.postJson<CustomTone>('/cover-tones/saved', { color }),
    deleteCustomTone: (id) => http.delete(`/cover-tones/saved/${id}`),
    listWishes({ page, query, status, sort, size }) {
      const params = new URLSearchParams({ page: String(page), status, sort, size: String(size) })
      if (query.trim()) {
        params.set('query', query.trim())
      }
      return http.getJson<WishPage>(`/wishes?${params}`)
    },
    countWishes: () => http.getJson<WishCounts>('/wishes/counts'),
    getWish: (id) => http.getJson<Wish>(`/wishes/${id}`),
    createWish: (request) => http.postJson<Wish>('/wishes', request),
    updateWish: (id, request) => http.putJson<Wish>(`/wishes/${id}`, request),
    deleteWish: (id) => http.delete(`/wishes/${id}`),
    abandonWish: (id) => http.postJson<Wish>(`/wishes/${id}/abandonment`, {}),
    resumeWish: (id) => http.delete(`/wishes/${id}/abandonment`),
    acquireWish: (id, copy) => http.postJson<Copy>(`/wishes/${id}/acquisition`, copy),
    getAppearance: () => http.getJson<Appearance>('/appearance'),
    saveAppearance: (appearance) => http.putJson<Appearance>('/appearance', appearance),
    async restoreAppearance() {
      await http.delete('/appearance')
      return http.getJson<Appearance>('/appearance')
    },
    // Asks for as little as possible, only to know whether the service answers
    async checkService() {
      await http.getJson('/copies?page=0&size=1', { timeoutMs: startupTimeoutMs })
    },
  }
}

/** The search of the screens that mark copies, which also looks at the names of the authors. */
function selectionParams(
  query: string,
  filter: SelectionFilter,
  group?: ChosenGroup | null,
): URLSearchParams {
  const params = new URLSearchParams({ searchAuthors: 'true' })
  for (const [name, value] of Object.entries({ query: query.trim(), ...filter, ...group })) {
    if (value) {
      params.set(name, String(value))
    }
  }
  return params
}

/** Leaves out what is not being filtered. */
function loanParams(
  page: number,
  query: string,
  size: number,
  filter: Record<string, string | null>,
): URLSearchParams {
  const params = new URLSearchParams({ page: String(page), size: String(size) })
  for (const [name, value] of Object.entries({ query: query.trim(), ...filter })) {
    if (value) {
      params.set(name, value)
    }
  }
  return params
}
