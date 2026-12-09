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

/** What the list is narrowed to, besides the search. */
export interface LibraryFilters {
  collectionId?: number
  situation?: Situation
}

export type Situation = 'lent' | 'shelf'

const COLLECTION_PARAM = 'colecao'
const SITUATION_PARAM = 'situacao'
const SITUATIONS: Record<string, Situation> = { emprestado: 'lent', 'no-acervo': 'shelf' }
const SITUATION_NAMES: Record<Situation, string> = { lent: 'emprestado', shelf: 'no-acervo' }

export function filtersInAddress(query: LocationQuery): LibraryFilters {
  const collection = Number(query[COLLECTION_PARAM])
  const situation = SITUATIONS[String(query[SITUATION_PARAM])]
  return {
    ...(Number.isInteger(collection) && collection > 0 && { collectionId: collection }),
    ...(situation && { situation }),
  }
}

/** The library, narrowed by what was searched for and by the filters. */
export function libraryLocation(
  term = '',
  page = 1,
  filters: LibraryFilters = {},
): RouteLocationRaw {
  return {
    name: 'library',
    query: {
      ...(term.trim() && { [SEARCH_PARAM]: term }),
      ...(page > 1 && { [PAGE_PARAM]: String(page) }),
      ...(filters.collectionId && { [COLLECTION_PARAM]: String(filters.collectionId) }),
      ...(filters.situation && { [SITUATION_PARAM]: SITUATION_NAMES[filters.situation] }),
    },
  }
}
