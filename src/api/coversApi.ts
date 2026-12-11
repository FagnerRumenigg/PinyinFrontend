import type { CoverImage } from '@/types/catalog'

import { backend } from './activeBackend'

export function getCover(copyId: number): Promise<CoverImage> {
  return backend.getCover(copyId)
}

export function saveCover(copyId: number, image: CoverImage): Promise<void> {
  return backend.saveCover(copyId, image)
}

export function removeCover(copyId: number): Promise<void> {
  return backend.removeCover(copyId)
}
