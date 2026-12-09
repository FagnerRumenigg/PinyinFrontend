import type {
  Loan,
  LoanedCopyPage,
  LoanHistorySearch,
  LoanRequest,
  OpenLoanSearch,
  ReturnRequest,
} from '@/types/loan'

import { backend } from './activeBackend'

export function lendCopy(id: number, loan: LoanRequest): Promise<Loan> {
  return backend.lendCopy(id, loan)
}

export function returnCopy(id: number, request: ReturnRequest): Promise<Loan> {
  return backend.returnCopy(id, request)
}

export function listLoans(search: OpenLoanSearch): Promise<LoanedCopyPage> {
  return backend.listLoans(search)
}

export function listLoanHistory(search: LoanHistorySearch): Promise<LoanedCopyPage> {
  return backend.listLoanHistory(search)
}

export function suggestRecipients(query: string): Promise<string[]> {
  return backend.suggestRecipients(query)
}
