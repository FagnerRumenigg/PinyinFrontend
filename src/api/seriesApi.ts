import type { Series } from '@/types/series'

import { getJson } from './httpClient'

export function searchSeries(query: string): Promise<Series[]> {
  return getJson<Series[]>(`/series?${new URLSearchParams({ query: query.trim() })}`)
}
