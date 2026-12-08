import { ApiError } from '@/api/ApiError'
import type { CopyRequest, CopySort, Listing, WorkType } from '@/types/copy'
import type { Removal, RemovalReason, RemovalSearch, RemovalSort } from '@/types/removal'

// Shape and type of what arrives from the window; the business rules stay in the back-end

const MAXIMUM_QUERY_LENGTH = 500
const WORK_TYPES: readonly unknown[] = ['BOOK', 'COMIC', 'MANGA']
const SORTS: readonly unknown[] = ['SHELF', 'TITLE', 'TITLE_DESC', 'NEWEST']
const REMOVAL_REASONS: readonly unknown[] = ['DONATED', 'SOLD', 'LOST']
const REMOVAL_SORTS: readonly unknown[] = ['RECENT', 'OLDEST', 'TITLE']

export function id(value: unknown): number {
  return Number.isSafeInteger(value) && (value as number) > 0 ? (value as number) : reject()
}

export function pageNumber(value: unknown): number {
  return Number.isSafeInteger(value) && (value as number) >= 0 ? (value as number) : reject()
}

export function listing(value: unknown): Listing | undefined {
  if (value === undefined) {
    return undefined
  }
  const { sort, size } = (value ?? {}) as Record<string, unknown>
  return SORTS.includes(sort) ? { sort: sort as CopySort, size: id(size) } : reject()
}

export function text(value: unknown): string {
  return typeof value === 'string' && value.length <= MAXIMUM_QUERY_LENGTH ? value : reject()
}

/** Copies only the known fields, so that nothing else reaches the back-end. */
export function copyRequest(value: unknown): CopyRequest {
  if (typeof value !== 'object' || value === null) {
    return reject()
  }
  const request = value as Record<string, unknown>
  const authors = request.authors
  if (typeof request.title !== 'string' || !Array.isArray(authors)) {
    return reject()
  }
  return {
    title: request.title,
    type:
      request.type === null || WORK_TYPES.includes(request.type)
        ? (request.type as WorkType | null)
        : reject(),
    authors: authors.map((author) => (typeof author === 'string' ? author : reject())),
    publisher: optionalText(request.publisher),
    language: optionalText(request.language),
    format: optionalText(request.format),
    isbn: optionalText(request.isbn),
    series: optionalText(request.series),
    volume: request.volume === null ? null : pageNumber(request.volume),
    acquiredOn: optionalText(request.acquiredOn),
    notes: optionalText(request.notes),
  }
}

export function removalRequest(value: unknown): Removal {
  const request = record(value)
  return {
    removedOn: text(request.removedOn),
    reason: optionalReason(request.reason),
    note: optionalText(request.note),
  }
}

export function removalSearch(value: unknown): RemovalSearch {
  const search = record(value)
  return {
    page: pageNumber(search.page),
    query: text(search.query),
    reason: optionalReason(search.reason),
    sort: REMOVAL_SORTS.includes(search.sort) ? (search.sort as RemovalSort) : reject(),
    size: id(search.size),
  }
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : reject()
}

function optionalReason(value: unknown): RemovalReason | null {
  return value === null || REMOVAL_REASONS.includes(value)
    ? (value as RemovalReason | null)
    : reject()
}

function optionalText(value: unknown): string | null {
  return value === null || typeof value === 'string' ? value : reject()
}

function reject(): never {
  throw new ApiError('Pedido inválido.')
}
