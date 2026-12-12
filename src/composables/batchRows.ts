import type { CatalogEdition } from '@/types/catalog'
import type { CopyRequest } from '@/types/copy'

import type { PhotoReading } from './usePhotoQueue'

/** The biggest series that one row registers at once: more is a misreading. */
const MAXIMUM_VOLUMES = 100

/** One book, or one series, read from the photos, for the person to check before registering. */
export interface BatchRow {
  /** The key of the reading it came from */
  key: number
  selected: boolean
  title: string
  authors: string[]
  publisher: string | null
  isbn: string | null
  cover: CatalogEdition['cover']
  /** What the title was read as, to show where it came from */
  read: string
  /** True when the catalog confirmed the title, false when it is only what the photo said */
  isInCatalog: boolean
  candidates: CatalogEdition[]
  volumeFrom: string
  volumeTo: string
  /** Something to check before registering, such as a book already in the library */
  warning: string | null
  state: 'waiting' | 'saved' | 'failed'
  /** How many of its copies are already registered */
  savedCount: number
  problem: string | null
}

const REGISTRABLE: readonly PhotoReading['status'][] = ['found', 'choosing', 'missing']

function volumesRead({ volume, spines }: PhotoReading): Pick<BatchRow, 'volumeFrom' | 'volumeTo'> {
  if (volume) {
    return { volumeFrom: String(volume), volumeTo: '' }
  }
  return spines && spines > 1
    ? { volumeFrom: '1', volumeTo: String(spines) }
    : { volumeFrom: '', volumeTo: '' }
}

/** Takes what the catalog knows about an edition, or only the name when there is none. */
export function applyEdition(row: BatchRow, edition: CatalogEdition | null) {
  row.isInCatalog = edition !== null
  row.title = edition?.title ?? row.read
  row.authors = edition?.authors ?? []
  row.publisher = edition?.publisher ?? null
  row.isbn = edition?.isbn ?? null
  row.cover = edition?.cover ?? null
}

/**
 * The books of the readings that can be registered. Only what the catalog confirmed starts
 * selected: a name read from a photo may be an author or a publisher.
 */
export function buildRows(readings: PhotoReading[]): BatchRow[] {
  return readings
    .filter(({ status }) => REGISTRABLE.includes(status))
    .map((reading) => {
      const candidates = reading.candidates ?? []
      const edition = reading.edition ?? candidates[0] ?? null
      const row: BatchRow = {
        key: reading.key,
        selected: edition !== null,
        title: '',
        authors: [],
        publisher: null,
        isbn: reading.isbn ?? null,
        cover: null,
        read: reading.title ?? '',
        isInCatalog: false,
        candidates,
        ...volumesRead(reading),
        warning: null,
        state: 'waiting',
        savedCount: 0,
        problem: null,
      }
      applyEdition(row, edition)
      row.isbn ??= reading.isbn ?? null
      return row
    })
}

/** The volumes of a row: from the first to the last, or none when it is a single book. */
export function volumesOf(row: Pick<BatchRow, 'volumeFrom' | 'volumeTo'>): (number | null)[] {
  const first = Number(row.volumeFrom)
  if (!row.volumeFrom.trim()) {
    return [null]
  }
  const last = row.volumeTo.trim() ? Number(row.volumeTo) : first
  return Array.from({ length: last - first + 1 }, (_, index) => first + index)
}

/** Why the volumes cannot be registered, or null when they can. */
export function volumeProblem(row: Pick<BatchRow, 'volumeFrom' | 'volumeTo'>): string | null {
  const whole = /^[1-9]\d*$/
  const from = row.volumeFrom.trim()
  const to = row.volumeTo.trim()
  if (!from && !to) {
    return null
  }
  if (!whole.test(from) || (to && !whole.test(to))) {
    return 'Use números inteiros, a partir de 1.'
  }
  if (Number(to || from) < Number(from)) {
    return 'O último volume vem depois do primeiro.'
  }
  return Number(to || from) - Number(from) >= MAXIMUM_VOLUMES
    ? `No máximo ${MAXIMUM_VOLUMES} volumes por vez.`
    : null
}

/** Whether the row can be registered as it is. */
export function isReady(row: BatchRow): boolean {
  return row.title.trim() !== '' && volumeProblem(row) === null
}

/** The request of one copy of a row. Many volumes are a series, and no one ISBN fits them all. */
export function requestOf(row: BatchRow, volume: number | null, ofMany: boolean): CopyRequest {
  const title = row.title.trim()
  return {
    title,
    type: null,
    authors: row.authors,
    publisher: row.publisher,
    language: null,
    format: null,
    isbn: ofMany ? null : row.isbn,
    series: volume === null ? null : title,
    volume,
    acquiredOn: null,
    notes: null,
  }
}
