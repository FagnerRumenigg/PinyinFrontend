import type { CopyRequest, WorkType } from './copy'

/** A saved series and what its volumes usually share. */
export interface Series {
  name: string
  editionName: string | null
  authors: string[]
  type: WorkType | null
  publisher: string | null
}

/** The data of a work, to create at once the copies of its volumes, numbered from 1. */
export interface SeriesRegistrationRequest extends Pick<
  CopyRequest,
  'title' | 'series' | 'editionName' | 'type' | 'authors' | 'publisher' | 'collectionIds'
> {
  volumes: number
}

export interface SeriesRegistration {
  registered: number
  /** The volumes the person already had, which were not created again */
  skippedVolumes: number[]
}
