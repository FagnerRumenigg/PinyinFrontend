import type { LocationQuery, RouteLocationRaw } from 'vue-router'

import { REASONS, REMOVAL_SORT_OPTIONS } from '@/composables/removalLabels'
import type { RemovalReason, RemovalSort } from '@/types/removal'

/** What is being looked at in the history; it lives in the address, so that going back works. */
export interface HistoryFilters {
  term: string
  reason: RemovalReason | null
  sort: RemovalSort
  /** Starts at one */
  page: number
}

// "busca" belongs to the search of the header, which looks only in the library
export function historyFilters(query: LocationQuery): HistoryFilters {
  const page = Number(query.pagina)
  return {
    term: typeof query.titulo === 'string' ? query.titulo : '',
    reason: REASONS.find((reason) => reason === query.motivo) ?? null,
    sort: REMOVAL_SORT_OPTIONS.find((option) => option.value === query.ordem)?.value ?? 'RECENT',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  }
}

export function historyLocation({ term, reason, sort, page }: HistoryFilters): RouteLocationRaw {
  return {
    name: 'history',
    query: {
      ...(term.trim() && { titulo: term }),
      ...(reason && { motivo: reason }),
      ...(sort !== 'RECENT' && { ordem: sort }),
      ...(page > 1 && { pagina: String(page) }),
    },
  }
}
