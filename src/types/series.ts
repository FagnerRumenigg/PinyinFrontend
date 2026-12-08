import type { WorkType } from './copy'

/** A saved series and what its volumes usually share. */
export interface Series {
  name: string
  authors: string[]
  type: WorkType | null
  publisher: string | null
  language: string | null
  format: string | null
}
