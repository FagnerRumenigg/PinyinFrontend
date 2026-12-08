import { ApiError } from '@/api/ApiError'
import type { CopyRequest, CopySort, Listing, WorkType } from '@/types/copy'

// Shape and type of what arrives from the window; the business rules stay in the back-end

const MAXIMUM_QUERY_LENGTH = 500
const WORK_TYPES: readonly unknown[] = ['BOOK', 'COMIC', 'MANGA']
const SORTS: readonly unknown[] = ['SHELF', 'TITLE', 'TITLE_DESC', 'NEWEST']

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

function optionalText(value: unknown): string | null {
  return value === null || typeof value === 'string' ? value : reject()
}

function reject(): never {
  throw new ApiError('Pedido inválido.')
}
