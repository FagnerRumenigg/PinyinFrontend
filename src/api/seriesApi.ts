import type { Series } from '@/types/series'

import { backend } from './activeBackend'

export function searchSeries(query: string): Promise<Series[]> {
  return backend.searchSeries(query)
}
