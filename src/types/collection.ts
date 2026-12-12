import type { CopySummary } from './copy'

export type CollectionSort = 'NAME' | 'NAME_DESC' | 'NEWEST'

/** A collection as a copy mentions it. */
export interface CollectionRef {
  id: number
  name: string
}

export interface Collection extends CollectionRef {
  description: string | null
  copyCount: number
  /** Up to three copies, the last registered first */
  preview: CopySummary[]
}

/** Which collections to list, a page at a time */
export interface CollectionSearch {
  query?: string
  sort?: CollectionSort
  /** Only these, as to know the names of the chosen ones */
  ids?: number[]
  /** Starts at zero */
  page?: number
  size?: number
}

export interface CollectionPage {
  items: Collection[]
  totalElements: number
  totalPages: number
}

export interface CollectionRequest {
  name: string
  description: string | null
}
