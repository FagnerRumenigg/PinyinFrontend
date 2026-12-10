import type { CatalogEdition } from '@/types/catalog'

import { backend } from './activeBackend'

export function searchCatalog(title: string): Promise<CatalogEdition[]> {
  return backend.searchCatalog(title)
}

export function findInCatalog(isbn: string): Promise<CatalogEdition | null> {
  return backend.findInCatalog(isbn)
}
