export type WorkType = 'BOOK' | 'COMIC' | 'MANGA'

export interface CopySummary {
  id: number
  title: string
  type: WorkType | null
  authors: string[]
  series: string | null
  volume: number | null
  isbn: string | null
  fallbackCoverColor: string
}

export interface CopyPage {
  items: CopySummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

/** Data sent to register or edit a copy; only the title is required by the back-end. */
export interface CopyRequest {
  title: string
  type: WorkType | null
  authors: string[]
  publisher: string | null
  language: string | null
  format: string | null
  isbn: string | null
  series: string | null
  /** null when not informed, zero for a single volume, otherwise its number */
  volume: number | null
  acquiredOn: string | null
  notes: string | null
}

export interface Copy extends CopyRequest {
  id: number
  fallbackCoverColor: string
  createdAt: string
}
