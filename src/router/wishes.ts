import type { LocationQuery, RouteLocationRaw } from 'vue-router'

import { WISH_SORT_OPTIONS } from '@/composables/wishLabels'
import type { WishSort, WishStatus } from '@/types/wish'

/** What is being looked at in the wishes; it lives in the address, so that going back works. */
export interface WishFilters {
  status: WishStatus
  term: string
  sort: WishSort
  /** Starts at one */
  page: number
}

const TABS: Record<WishStatus, string | null> = {
  PENDING: null,
  FULFILLED: 'realizados',
  ABANDONED: 'desistidos',
}

// "busca" belongs to the search of the header, which looks only in the library
export function wishFilters(query: LocationQuery): WishFilters {
  const page = Number(query.pagina)
  const statuses = Object.keys(TABS) as WishStatus[]
  return {
    status: statuses.find((status) => TABS[status] === query.aba) ?? 'PENDING',
    term: typeof query.titulo === 'string' ? query.titulo : '',
    sort: WISH_SORT_OPTIONS.find(({ value }) => value === query.ordem)?.value ?? 'NEWEST',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  }
}

export function wishesLocation({ status, term, sort, page }: WishFilters): RouteLocationRaw {
  const tab = TABS[status]
  return {
    name: 'wishes',
    query: {
      ...(tab && { aba: tab }),
      ...(term.trim() && { titulo: term }),
      ...(sort !== 'NEWEST' && { ordem: sort }),
      ...(page > 1 && { pagina: String(page) }),
    },
  }
}
