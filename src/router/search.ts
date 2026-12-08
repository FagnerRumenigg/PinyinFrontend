import type { LocationQuery, RouteLocationRaw } from 'vue-router'

/** The search term lives in the address, so that going back works. */
const SEARCH_PARAM = 'busca'
const PAGE_PARAM = 'pagina'

export function searchTerm(query: LocationQuery): string {
  const value = query[SEARCH_PARAM]
  return typeof value === 'string' ? value : ''
}

/** Page of the list, starting at one. */
export function pageInAddress(query: LocationQuery): number {
  const page = Number(query[PAGE_PARAM])
  return Number.isInteger(page) && page > 1 ? page : 1
}

/** The library, filtered when there is something to search for. */
export function libraryLocation(term = '', page = 1): RouteLocationRaw {
  return {
    name: 'library',
    query: {
      ...(term.trim() && { [SEARCH_PARAM]: term }),
      ...(page > 1 && { [PAGE_PARAM]: String(page) }),
    },
  }
}
