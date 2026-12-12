import { ApiError } from '@/api/ApiError'
import type { CoverImage, CoverType } from '@/types/catalog'
import type { CollectionRequest, CollectionSort, CollectionSearch } from '@/types/collection'
import type {
  ChosenGroup,
  CopyRequest,
  CopySort,
  Listing,
  SelectionFilter,
  WorkType,
} from '@/types/copy'
import type {
  LoanHistorySearch,
  LoanOutcome,
  LoanRequest,
  LoanStatus,
  OpenLoanSearch,
  ReturnRequest,
} from '@/types/loan'
import type { RemovalReason, RemovalRequest, RemovalSearch, RemovalSort } from '@/types/removal'
import type { ShelfLayout, ShelfRequest } from '@/types/shelf'
import { SUGGESTION_FIELDS, type SuggestionField } from '@/types/suggestion'
import type { DesiredEdition, WishRequest, WishSearch, WishSort, WishStatus } from '@/types/wish'

// Shape and type of what arrives from the window; the business rules stay in the back-end

const MAXIMUM_QUERY_LENGTH = 500
const MAXIMUM_TONES = 100
const COLOR = /^#[0-9A-F]{6}$/i
const COVER_TYPES: readonly unknown[] = ['image/jpeg', 'image/png', 'image/webp']
// 5 MB written in Base64
const MAXIMUM_COVER_LENGTH = Math.ceil((5 * 1024 * 1024) / 3) * 4
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/
const WORK_TYPES: readonly unknown[] = ['BOOK', 'COMIC', 'MANGA']
const SORTS: readonly unknown[] = ['SHELF', 'TITLE', 'TITLE_DESC', 'NEWEST']
const COLLECTION_SORTS: readonly unknown[] = ['NAME', 'NAME_DESC', 'NEWEST']
const REMOVAL_REASONS: readonly unknown[] = ['DONATED', 'SOLD', 'LOST']
const REMOVAL_SORTS: readonly unknown[] = ['RECENT', 'OLDEST', 'TITLE']
const LOAN_STATUSES: readonly unknown[] = ['ON_TIME', 'OVERDUE', 'NO_DUE_DATE']
const LOAN_OUTCOMES: readonly unknown[] = ['RETURNED', 'NOT_RETURNED']
const WISH_STATUSES: readonly unknown[] = ['PENDING', 'FULFILLED', 'ABANDONED']
const WISH_SORTS: readonly unknown[] = ['NEWEST', 'OLDEST', 'TITLE']
const DESIRED_EDITIONS: readonly unknown[] = ['ANY', 'ILLUSTRATED']

export function colors(value: unknown): string[] {
  const isList =
    Array.isArray(value) &&
    value.length <= MAXIMUM_TONES &&
    value.every((color) => typeof color === 'string' && COLOR.test(color))
  return isList ? (value as string[]) : reject()
}

export function coverImage(value: unknown): CoverImage {
  const { contentType, data } = record(value)
  const isImage =
    COVER_TYPES.includes(contentType) &&
    typeof data === 'string' &&
    data.length <= MAXIMUM_COVER_LENGTH &&
    BASE64.test(data)
  return isImage ? { contentType: contentType as CoverType, data: data as string } : reject()
}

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
  const { sort, size, collectionId, excludedCollectionId, searchAuthors, lent, unplaced } =
    record(value)
  if (!SORTS.includes(sort)) {
    return reject()
  }
  return {
    sort: sort as CopySort,
    size: id(size),
    ...(collectionId !== undefined && { collectionId: id(collectionId) }),
    ...(excludedCollectionId !== undefined && {
      excludedCollectionId: id(excludedCollectionId),
    }),
    ...(searchAuthors !== undefined && { searchAuthors: searchAuthors === true }),
    ...(lent !== undefined && { lent: lent === true }),
    ...(unplaced !== undefined && { unplaced: unplaced === true }),
  }
}

export function selectionFilter(value: unknown): SelectionFilter {
  const { collectionId, excludedCollectionId, unplaced } = record(value)
  return {
    ...(collectionId !== undefined && { collectionId: id(collectionId) }),
    ...(excludedCollectionId !== undefined && {
      excludedCollectionId: id(excludedCollectionId),
    }),
    ...(unplaced !== undefined && { unplaced: unplaced === true }),
  }
}

export function chosenGroup(value: unknown): ChosenGroup | null {
  if (value === null) {
    return null
  }
  const { series, author } = record(value)
  return series === undefined ? { author: text(author) } : { series: text(series) }
}

export function ids(value: unknown): number[] {
  return Array.isArray(value) ? value.map(id) : reject()
}

export function collectionSearch(value: unknown): CollectionSearch {
  const { query, sort, ids: chosen, page, size } = record(value)
  if (sort !== undefined && !COLLECTION_SORTS.includes(sort)) {
    return reject()
  }
  return {
    ...(query !== undefined && { query: text(query) }),
    ...(sort !== undefined && { sort: sort as CollectionSort }),
    ...(chosen !== undefined && { ids: ids(chosen) }),
    ...(page !== undefined && { page: pageNumber(page) }),
    ...(size !== undefined && { size: id(size) }),
  }
}

export function collectionRequest(value: unknown): CollectionRequest {
  const request = record(value)
  return { name: text(request.name), description: optionalText(request.description) }
}

export function shelfRequest(value: unknown): ShelfRequest {
  return { name: text(record(value).name) }
}

export function shelfLayout(value: unknown): ShelfLayout {
  const { rows } = record(value)
  if (!Array.isArray(rows)) {
    reject()
  }
  return {
    rows: rows.map((row) => {
      const { rowId, copyIds, pileStarts } = record(row)
      return { rowId: id(rowId), copyIds: ids(copyIds), pileStarts: ids(pileStarts) }
    }),
  }
}

export function text(value: unknown): string {
  return typeof value === 'string' && value.length <= MAXIMUM_QUERY_LENGTH ? value : reject()
}

export function suggestionField(value: unknown): SuggestionField {
  return SUGGESTION_FIELDS.find((field) => field === value) ?? reject()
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
    ...(request.collectionIds !== undefined && { collectionIds: ids(request.collectionIds) }),
  }
}

export function removalRequest(value: unknown): RemovalRequest {
  const request = record(value)
  return {
    removedOn: text(request.removedOn),
    reason: optionalOneOf<RemovalReason>(REMOVAL_REASONS, request.reason),
    note: optionalText(request.note),
    loanOutcome: optionalOneOf<LoanOutcome>(LOAN_OUTCOMES, request.loanOutcome),
  }
}

export function removalSearch(value: unknown): RemovalSearch {
  const search = record(value)
  return {
    page: pageNumber(search.page),
    query: text(search.query),
    reason: optionalOneOf<RemovalReason>(REMOVAL_REASONS, search.reason),
    sort: REMOVAL_SORTS.includes(search.sort) ? (search.sort as RemovalSort) : reject(),
    size: id(search.size),
  }
}

export function loanRequest(value: unknown): LoanRequest {
  const request = record(value)
  return {
    recipient: text(request.recipient),
    lentOn: text(request.lentOn),
    dueOn: optionalText(request.dueOn),
    note: optionalText(request.note),
  }
}

export function returnRequest(value: unknown): ReturnRequest {
  const request = record(value)
  return { returnedOn: text(request.returnedOn), note: optionalText(request.note) }
}

export function openLoanSearch(value: unknown): OpenLoanSearch {
  const search = record(value)
  return {
    page: pageNumber(search.page),
    query: text(search.query),
    status: optionalOneOf<LoanStatus>(LOAN_STATUSES, search.status),
    size: id(search.size),
  }
}

export function loanHistorySearch(value: unknown): LoanHistorySearch {
  const search = record(value)
  return {
    page: pageNumber(search.page),
    query: text(search.query),
    outcome: optionalOneOf<LoanOutcome>(LOAN_OUTCOMES, search.outcome),
    size: id(search.size),
  }
}

export function wishRequest(value: unknown): WishRequest {
  const request = record(value)
  const authors = request.authors
  if (typeof request.title !== 'string' || !Array.isArray(authors)) {
    return reject()
  }
  return {
    title: request.title,
    authors: authors.map((author) => (typeof author === 'string' ? author : reject())),
    desiredEdition: optionalOneOf<DesiredEdition>(DESIRED_EDITIONS, request.desiredEdition),
    link: optionalText(request.link),
    note: optionalText(request.note),
  }
}

export function wishSearch(value: unknown): WishSearch {
  const search = record(value)
  return {
    page: pageNumber(search.page),
    query: text(search.query),
    status: WISH_STATUSES.includes(search.status) ? (search.status as WishStatus) : reject(),
    sort: WISH_SORTS.includes(search.sort) ? (search.sort as WishSort) : reject(),
    size: id(search.size),
  }
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : reject()
}

function optionalOneOf<T>(allowed: readonly unknown[], value: unknown): T | null {
  return value === null || allowed.includes(value) ? (value as T | null) : reject()
}

function optionalText(value: unknown): string | null {
  return value === null || typeof value === 'string' ? value : reject()
}

function reject(): never {
  throw new ApiError('Pedido inválido.')
}
