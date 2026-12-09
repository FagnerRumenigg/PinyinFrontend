import type { Removal, RemovalRequest, RemovalSearch, RemovedCopyPage } from '@/types/removal'

import { backend } from './activeBackend'

export function listRemovals(search: RemovalSearch): Promise<RemovedCopyPage> {
  return backend.listRemovals(search)
}

export function removeCopy(id: number, removal: RemovalRequest): Promise<Removal> {
  return backend.removeCopy(id, removal)
}

export function restoreCopy(id: number): Promise<void> {
  return backend.restoreCopy(id)
}
