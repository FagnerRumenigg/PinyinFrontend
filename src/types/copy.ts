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
