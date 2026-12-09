import type { LocationQuery, RouteLocationRaw } from 'vue-router'

import { OUTCOMES, STATUSES } from '@/composables/loanLabels'
import type { LoanOutcome, LoanStatus } from '@/types/loan'

/** What is being looked at in the loans; it lives in the address, so that going back works. */
export interface LoanFilters {
  isHistory: boolean
  term: string
  /** Only for the open loans */
  status: LoanStatus | null
  /** Only for the history */
  outcome: LoanOutcome | null
  /** Starts at one */
  page: number
}

export function loanFilters(query: LocationQuery): LoanFilters {
  const isHistory = query.aba === 'historico'
  const page = Number(query.pagina)
  return {
    isHistory,
    term: typeof query.filtro === 'string' ? query.filtro : '',
    status: isHistory ? null : (STATUSES.find((status) => status === query.situacao) ?? null),
    outcome: isHistory
      ? (OUTCOMES.find((outcome) => outcome === query.encerramento) ?? null)
      : null,
    page: Number.isInteger(page) && page > 1 ? page : 1,
  }
}

export function loanLocation(filters: Partial<LoanFilters> = {}): RouteLocationRaw {
  const { isHistory, term, status, outcome, page = 1 } = filters
  return {
    name: 'loans',
    query: {
      ...(isHistory && { aba: 'historico' }),
      ...(term?.trim() && { filtro: term }),
      ...(status && { situacao: status }),
      ...(outcome && { encerramento: outcome }),
      ...(page > 1 && { pagina: String(page) }),
    },
  }
}
