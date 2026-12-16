import type { BookReadingFields, CatalogEdition } from '@/types/catalog'
import type { Copy, CopyRequest, WorkType } from '@/types/copy'
import type { Series } from '@/types/series'

export type VolumeKind = 'unknown' | 'single' | 'numbered'

/** The form as the user types it, before it becomes a request. */
export interface CopyDraft {
  title: string
  type: WorkType | ''
  authors: string
  publisher: string
  language: string
  format: string
  isbn: string
  series: string
  volumeKind: VolumeKind
  volumeNumber: string
  acquiredOn: string
  notes: string
  collectionIds: number[]
}

const AUTHOR_SEPARATOR = ';'

export function emptyDraft(): CopyDraft {
  return {
    title: '',
    type: '',
    authors: '',
    publisher: '',
    language: '',
    format: '',
    isbn: '',
    series: '',
    volumeKind: 'unknown',
    volumeNumber: '',
    acquiredOn: '',
    notes: '',
    collectionIds: [],
  }
}

/** A new draft, filled with what came in the address (for instance, from a search). */
export function initialDraft(query: Record<string, unknown>): CopyDraft {
  const text = (value: unknown) => (typeof value === 'string' ? value : '')
  return { ...emptyDraft(), title: text(query.titulo), isbn: text(query.isbn) }
}

/** The saved copy as it is shown in the form. */
export function toDraft(copy: Copy): CopyDraft {
  const numbered = copy.volume === 0 ? 'single' : 'numbered'
  return {
    title: copy.title,
    type: copy.type ?? '',
    authors: joinAuthors(copy.authors),
    publisher: copy.publisher ?? '',
    language: copy.language ?? '',
    format: copy.format ?? '',
    isbn: copy.isbn ?? '',
    series: copy.series ?? '',
    volumeKind: copy.volume === null ? 'unknown' : numbered,
    volumeNumber: copy.volume ? String(copy.volume) : '',
    acquiredOn: copy.acquiredOn ?? '',
    notes: copy.notes ?? '',
    collectionIds: copy.collections.map(({ id }) => id).sort((first, second) => first - second),
  }
}

/** Fills only the empty fields and returns the names of the ones filled. */
export function fillFromSeries(draft: CopyDraft, series: Series): string[] {
  const filled: string[] = []
  function fill<Field extends 'authors' | 'type' | 'publisher' | 'language' | 'format'>(
    field: Field,
    value: CopyDraft[Field] | null,
    label: string,
  ) {
    if (!draft[field] && value) {
      draft[field] = value
      filled.push(label)
    }
  }
  fill('authors', joinAuthors(series.authors), 'autores')
  fill('type', series.type, 'tipo')
  fill('publisher', series.publisher, 'editora')
  fill('language', series.language, 'idioma')
  fill('format', series.format, 'formato')
  return filled
}

/** The form for the next copy: inside a series, what is shared stays and the volume advances. */
export function nextDraft(saved: CopyDraft): CopyDraft {
  if (!saved.series.trim()) {
    return emptyDraft()
  }
  const { series, authors, type, publisher, language, format } = saved
  const next = { ...emptyDraft(), series, authors, type, publisher, language, format }
  if (saved.volumeKind === 'numbered') {
    next.volumeKind = 'numbered'
    next.volumeNumber = String(Number(saved.volumeNumber) + 1)
  }
  return next
}

export function joinAuthors(authors: string[]): string {
  return authors.join(`${AUTHOR_SEPARATOR} `)
}

export function splitAuthors(authors: string): string[] {
  return authors
    .split(AUTHOR_SEPARATOR)
    .map((author) => author.trim())
    .filter((author) => author !== '')
}

/** Splits what is typed in the authors field: the finished names and the one being written. */
export function typedAuthor(authors: string): { kept: string; part: string } {
  const start = authors.lastIndexOf(AUTHOR_SEPARATOR) + 1
  const part = authors.slice(start).trimStart()
  return { kept: authors.slice(0, authors.length - part.length), part }
}

export function isMissingVolumeNumber(draft: CopyDraft): boolean {
  return draft.volumeKind === 'numbered' && !/^[1-9]\d*$/.test(String(draft.volumeNumber))
}

export function toRequest(draft: CopyDraft): CopyRequest {
  const volumes: Record<VolumeKind, number | null> = {
    unknown: null,
    single: 0,
    numbered: Number(draft.volumeNumber),
  }
  return {
    title: draft.title.trim(),
    type: draft.type || null,
    authors: splitAuthors(draft.authors),
    publisher: optional(draft.publisher),
    language: optional(draft.language),
    format: optional(draft.format),
    isbn: optional(draft.isbn),
    series: optional(draft.series),
    volume: volumes[draft.volumeKind],
    acquiredOn: optional(draft.acquiredOn),
    notes: optional(draft.notes),
    collectionIds: draft.collectionIds,
  }
}

function optional(value: string): string | null {
  return value.trim() || null
}

/** Only what the photo gave: the rest of the form stays as it was. */
export function draftFromReading(reading: BookReadingFields): Partial<CopyDraft> {
  const draft: Partial<CopyDraft> = {}
  if (reading.title) {
    draft.title = reading.title
  }
  if (reading.authors.length) {
    draft.authors = joinAuthors(reading.authors)
  }
  if (reading.publisher) {
    draft.publisher = reading.publisher
  }
  if (reading.isbn) {
    draft.isbn = reading.isbn
  }
  if (reading.volume) {
    draft.volumeKind = 'numbered'
    draft.volumeNumber = String(reading.volume)
  }
  return draft
}

/** What the catalog knows, ready to be reviewed. */
export function draftFromEdition(edition: CatalogEdition): CopyDraft {
  return {
    ...emptyDraft(),
    title: edition.title,
    authors: joinAuthors(edition.authors),
    publisher: edition.publisher ?? '',
    isbn: edition.isbn,
  }
}
