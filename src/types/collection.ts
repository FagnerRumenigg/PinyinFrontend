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

export interface CollectionRequest {
  name: string
  description: string | null
}
