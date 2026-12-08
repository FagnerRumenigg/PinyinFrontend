import type { Copy, CopyPage, CopyRequest, Listing } from '@/types/copy'

import { backend } from './activeBackend'

export function listCopies(page = 0, query = '', listing?: Listing): Promise<CopyPage> {
  return backend.listCopies(page, query, listing)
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
