import type { CopySummary } from './copy'

export type LoanOutcome = 'RETURNED' | 'NOT_RETURNED'

export type LoanStatus = 'ON_TIME' | 'OVERDUE' | 'NO_DUE_DATE'

/** Data to lend a copy; the expected date of return and the note are optional. */
export interface LoanRequest {
  recipient: string
  lentOn: string
  dueOn: string | null
  note: string | null
}

export interface ReturnRequest {
  returnedOn: string
  note: string | null
}

export interface Loan extends LoanRequest {
  /** Only while the loan is open */
  status: LoanStatus | null
  /** null while the loan is open, as the outcome and the note of the return */
  closedOn: string | null
  outcome: LoanOutcome | null
  returnNote: string | null
}

export interface LoanedCopy {
  copy: CopySummary
  loan: Loan
}

export interface LoanedCopyPage {
  items: LoanedCopy[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface OpenLoanSearch {
  /** Starts at zero */
  page: number
  /** Part of the title or of the name of the person */
  query: string
  status: LoanStatus | null
  size: number
}

export interface LoanHistorySearch {
  /** Starts at zero */
  page: number
  query: string
  outcome: LoanOutcome | null
  size: number
}
