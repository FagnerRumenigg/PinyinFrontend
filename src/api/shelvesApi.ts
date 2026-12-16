import type { ShelfDetail, ShelfLayout, ShelfRequest, ShelfPage } from '@/types/shelf'

import { backend } from './activeBackend'

export const SHELF_PAGE_SIZE = 24

export function listShelves(page = 0): Promise<ShelfPage> {
  return backend.listShelves(page, SHELF_PAGE_SIZE)
}

export function getShelf(id: number): Promise<ShelfDetail> {
  return backend.getShelf(id)
}

export function createShelf(request: ShelfRequest): Promise<ShelfDetail> {
  return backend.createShelf(request)
}

export function updateShelf(id: number, request: ShelfRequest): Promise<ShelfDetail> {
  return backend.updateShelf(id, request)
}

export function deleteShelf(id: number): Promise<void> {
  return backend.deleteShelf(id)
}

export function addShelfRow(id: number): Promise<ShelfDetail> {
  return backend.addShelfRow(id)
}

export function renameShelfRow(id: number, rowId: number, name: string): Promise<ShelfDetail> {
  return backend.renameShelfRow(id, rowId, name)
}

export function removeShelfRow(id: number, rowId: number): Promise<void> {
  return backend.removeShelfRow(id, rowId)
}

export function placeInShelf(id: number, rowId: number, copyIds: number[]): Promise<ShelfDetail> {
  return backend.placeInShelf(id, rowId, copyIds)
}

export function takeOutOfShelf(id: number, copyIds: number[]): Promise<ShelfDetail> {
  return backend.takeOutOfShelf(id, copyIds)
}

export function arrangeShelf(id: number, layout: ShelfLayout): Promise<ShelfDetail> {
  return backend.arrangeShelf(id, layout)
}

export function organizeShelf(id: number): Promise<ShelfDetail> {
  return backend.organizeShelf(id)
}
