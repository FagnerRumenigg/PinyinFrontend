import type { LoanOutcome, LoanStatus } from '@/types/loan'

export const STATUS_LABELS: Record<LoanStatus, string> = {
  ON_TIME: 'No prazo',
  OVERDUE: 'Em atraso',
  NO_DUE_DATE: 'Sem prazo',
}

export const OUTCOME_LABELS: Record<LoanOutcome, string> = {
  RETURNED: 'Devolvido',
  NOT_RETURNED: 'Sem devolução',
}

export const STATUSES = Object.keys(STATUS_LABELS) as LoanStatus[]

export const OUTCOMES = Object.keys(OUTCOME_LABELS) as LoanOutcome[]
