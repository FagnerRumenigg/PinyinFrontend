import type { LocationQuery, RouteLocationRaw } from 'vue-router'

/** The search term lives in the address, so that going back works. */
const SEARCH_PARAM = 'busca'

export function searchTerm(query: LocationQuery): string {
  const value = query[SEARCH_PARAM]
  return typeof value === 'string' ? value : ''
}

/** The library, filtered when there is something to search for. */
export function libraryLocation(term = ''): RouteLocationRaw {
  return { name: 'library', query: term.trim() ? { [SEARCH_PARAM]: term } : {} }
}
