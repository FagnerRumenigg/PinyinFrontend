import type { Copy, CopyRequest } from '@/types/copy'
import type { Wish, WishCounts, WishPage, WishRequest, WishSearch } from '@/types/wish'

import { backend } from './activeBackend'

export function listWishes(search: WishSearch): Promise<WishPage> {
  return backend.listWishes(search)
}

export function countWishes(): Promise<WishCounts> {
  return backend.countWishes()
}

export function getWish(id: number): Promise<Wish> {
  return backend.getWish(id)
}

export function createWish(request: WishRequest): Promise<Wish> {
  return backend.createWish(request)
}

export function updateWish(id: number, request: WishRequest): Promise<Wish> {
  return backend.updateWish(id, request)
}

export function deleteWish(id: number): Promise<void> {
  return backend.deleteWish(id)
}

export function abandonWish(id: number): Promise<Wish> {
  return backend.abandonWish(id)
}

export function resumeWish(id: number): Promise<void> {
  return backend.resumeWish(id)
}

export function acquireWish(id: number, copy: CopyRequest): Promise<Copy> {
  return backend.acquireWish(id, copy)
}
