import type {
  ChosenGroup,
  Copy,
  CopyPage,
  CopyRequest,
  Listing,
  SelectionFilter,
  SelectionSummary,
} from '@/types/copy'

import { backend } from './activeBackend'

export function listCopies(page = 0, query = '', listing?: Listing): Promise<CopyPage> {
  return backend.listCopies(page, query, listing)
}

export function summarizeSelection(
  query: string,
  filter: SelectionFilter,
): Promise<SelectionSummary> {
  return backend.summarizeSelection(query, filter)
}

/** The ids of the copies to mark, in the order of the shelf; all of them without a group. */
export function listSelectionIds(
  query: string,
  filter: SelectionFilter,
  group: ChosenGroup | null,
): Promise<number[]> {
  return backend.listSelectionIds(query, filter, group)
}

export function createCopy(request: CopyRequest): Promise<Copy> {
  return backend.createCopy(request)
}

export function getCopy(id: number): Promise<Copy> {
  return backend.getCopy(id)
}

export function updateCopy(id: number, request: CopyRequest): Promise<Copy> {
  return backend.updateCopy(id, request)
}

/** Every copy that answers the search, not only the first page of them. */
export async function listEveryCopy(query: string, listing: Listing) {
  const first = await listCopies(0, query, listing)
  const others = await Promise.all(
    Array.from({ length: Math.max(first.totalPages - 1, 0) }, (_, index) =>
      listCopies(index + 1, query, listing),
    ),
  )
  return [first, ...others].flatMap((page) => page.items)
}
