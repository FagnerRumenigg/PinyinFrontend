import type { CopySummary } from './copy'

/** A shelf as the list of shelves shows it. */
export interface Shelf {
  id: number
  name: string
  /** How many levels it has */
  rowCount: number
  /** Only the copies that are in the library */
  copyCount: number
}

export interface ShelfPage {
  items: Shelf[]
  totalElements: number
  totalPages: number
}

/** One level of a shelf, numbered from 1, with the copies in the order they are on it. */
export interface ShelfRow {
  id: number
  position: number
  /** null while the person has not named it */
  name: string | null
  copies: CopySummary[]
}

export interface ShelfDetail {
  id: number
  name: string
  rows: ShelfRow[]
}

/** Every level with the copies it must have, in order, and the ones that begin its piles. */
export interface ShelfLayout {
  rows: { rowId: number; copyIds: number[]; pileStarts: number[] }[]
}

export interface ShelfRequest {
  name: string
}
