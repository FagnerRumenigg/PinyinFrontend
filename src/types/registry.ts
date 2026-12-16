import type { WorkType } from './copy'

/** Names that exist only as written on books and loans. */
export type RegistryKind = 'series' | 'authors' | 'people'

export interface SeriesSummary {
  name: string
  editionName: string | null
  authors: string[]
  type: WorkType | null
  publisher: string | null
  /** Every volume saved, the ones that left the collection too */
  volumes: number
}

export interface AuthorSummary {
  name: string
  books: number
}

export interface PersonSummary {
  name: string
  loans: number
  openLoans: number
}

export interface RegistryEntries {
  series: SeriesSummary
  authors: AuthorSummary
  people: PersonSummary
}

export type RegistryEntry = RegistryEntries[RegistryKind]

/** What identifies an entry: its name and, for a series, the edition. */
export interface RegistryKey {
  name: string
  editionName?: string | null
}

export interface RegistrySearch {
  /** Starts at zero */
  page: number
  query: string
  size: number
}

export interface RegistryPage<Entry> {
  items: Entry[]
  totalElements: number
  totalPages: number
}

export interface Rename {
  name: string
  /** Confirms joining with another one that already has the new name */
  merge: boolean
}

export interface SeriesUpdate extends Rename {
  editionName: string | null
  authors: string[]
  type: WorkType | null
  publisher: string | null
}
