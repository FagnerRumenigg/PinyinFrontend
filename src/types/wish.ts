export type WishStatus = 'PENDING' | 'FULFILLED' | 'ABANDONED'

export type DesiredEdition = 'ANY' | 'ILLUSTRATED'

export type WishSort = 'NEWEST' | 'OLDEST' | 'TITLE'

/** Something to buy one day; it is not part of the library. */
export interface Wish {
  id: number
  title: string
  authors: string[]
  /** null while the edition was not chosen */
  desiredEdition: DesiredEdition | null
  link: string | null
  note: string | null
  fallbackCoverColor: string
  status: WishStatus
  createdAt: string
  /** The copy that fulfilled it */
  copyId: number | null
}

export interface WishRequest {
  title: string
  authors: string[]
  desiredEdition: DesiredEdition | null
  link: string | null
  note: string | null
}

export interface WishSearch {
  page: number
  query: string
  status: WishStatus
  sort: WishSort
  size: number
}

export interface WishPage {
  items: Wish[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface WishCounts {
  pending: number
  fulfilled: number
  abandoned: number
}
