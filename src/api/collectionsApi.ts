import type {
  Collection,
  CollectionRequest,
  CollectionPage,
  CollectionSearch,
} from '@/types/collection'

import { backend } from './activeBackend'

export function listCollections(search: CollectionSearch = {}): Promise<CollectionPage> {
  return backend.listCollections(search)
}

export function getCollection(id: number): Promise<Collection> {
  return backend.getCollection(id)
}

export function createCollection(request: CollectionRequest): Promise<Collection> {
  return backend.createCollection(request)
}

export function updateCollection(id: number, request: CollectionRequest): Promise<Collection> {
  return backend.updateCollection(id, request)
}

export function deleteCollection(id: number): Promise<void> {
  return backend.deleteCollection(id)
}

export function addToCollection(id: number, copyIds: number[]): Promise<Collection> {
  return backend.addToCollection(id, copyIds)
}

/** Takes the copy to that place of the manual order, which starts at zero. */
export function moveInCollection(id: number, copyId: number, position: number): Promise<void> {
  return backend.moveInCollection(id, copyId, position)
}

export function removeFromCollection(id: number, copyIds: number[]): Promise<Collection> {
  return backend.removeFromCollection(id, copyIds)
}
