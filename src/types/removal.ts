import type { CopySummary } from './copy'
import type { LoanOutcome } from './loan'

export type RemovalReason = 'DONATED' | 'SOLD' | 'LOST'

export type RemovalSort = 'RECENT' | 'OLDEST' | 'TITLE'

/** A departure from the collection; only the date is required. */
export interface Removal {
  removedOn: string
  reason: RemovalReason | null
  note: string | null
}

export interface RemovalRequest extends Removal {
  /** Required when the copy is lent: whether it came back before leaving */
  loanOutcome: LoanOutcome | null
}

export interface RemovedCopy {
  copy: CopySummary
  removal: Removal
}

export interface RemovedCopyPage {
  items: RemovedCopy[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface RemovalSearch {
  /** Starts at zero */
  page: number
  query: string
  reason: RemovalReason | null
  sort: RemovalSort
  size: number
}
