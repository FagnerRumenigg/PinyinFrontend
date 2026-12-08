import type { CopyRequest, WorkType } from '@/types/copy'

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
  }
}

/** A new draft, filled with what came in the address (for instance, from a search). */
export function initialDraft(query: Record<string, unknown>): CopyDraft {
  const text = (value: unknown) => (typeof value === 'string' ? value : '')
  return { ...emptyDraft(), title: text(query.titulo), isbn: text(query.isbn) }
}

export function splitAuthors(authors: string): string[] {
  return authors
    .split(AUTHOR_SEPARATOR)
    .map((author) => author.trim())
    .filter((author) => author !== '')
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
  }
}

function optional(value: string): string | null {
  return value.trim() || null
}
