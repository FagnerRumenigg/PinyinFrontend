import type { CollectionRef } from './collection'
import type { Loan } from './loan'
import type { Removal } from './removal'

export type WorkType = 'BOOK' | 'COMIC' | 'MANGA'

/** The state of conservation, from the best to the worst */
export const COPY_CONDITIONS = ['NEW', 'VERY_GOOD', 'GOOD', 'FAIR', 'DAMAGED'] as const

export type CopyCondition = (typeof COPY_CONDITIONS)[number]

export type CopySort = 'SHELF' | 'TITLE' | 'TITLE_DESC' | 'NEWEST'

/** Order and size of the pages; without it, the back-end uses the ones of the shelf. */
export interface Listing {
  /** MANUAL is the order the person made, which only collections have */
  sort: CopySort | 'MANUAL'
  size: number
  /** Only the copies of this collection */
  collectionId?: number
  /** Only the copies outside this collection */
  excludedCollectionId?: number
  /** true for the lent copies only, false for the ones on the shelf only */
  lent?: boolean
  /** The query also matches the names of the authors */
  searchAuthors?: boolean
  /** true for the copies that are on no shelf only */
  unplaced?: boolean
}

/** Which copies can be marked at once, besides the search */
export type SelectionFilter = Pick<Listing, 'collectionId' | 'excludedCollectionId' | 'unplaced'>

/** A series or an author, with how many copies are of it */
export interface SelectionGroup {
  name: string
  count: number
}

export interface SelectionSummary {
  total: number
  series: SelectionGroup[]
  authors: SelectionGroup[]
}

/** Only the copies of a series, or only the ones of an author */
export type ChosenGroup = { series: string } | { author: string }

export interface CopySummary {
  id: number
  title: string
  type: WorkType | null
  authors: string[]
  series: string | null
  volume: number | null
  isbn: string | null
  fallbackCoverColor: string
  /** null without a picture; it changes whenever the picture changes */
  coverId: string | null
  /** Informed only where copies are listed and on shelves */
  lent?: boolean
  /** Informed only on shelves: a new pile of its level begins at this copy */
  startsPile?: boolean
}

/** A copy as the library lists it. */
export interface CopyListItem extends CopySummary {
  lent: boolean
  collections: CollectionRef[]
}

export interface CopyPage {
  items: CopyListItem[]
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
  condition: CopyCondition | null
  /** Where the copy is, when the shelves do not tell */
  location: string | null
  /** What was paid for the copy */
  price: number | null
  /** Left out, the collections of the copy stay as they are */
  collectionIds?: number[]
}

export interface Copy extends Omit<CopyRequest, 'collectionIds'> {
  id: number
  fallbackCoverColor: string
  coverId: string | null
  createdAt: string
  /** null while the copy is in the collection */
  removal: Removal | null
  /** The open loan, null while the copy is not lent */
  loan: Loan | null
  collections: CollectionRef[]
}
