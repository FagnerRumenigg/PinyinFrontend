import type { Series, SeriesRegistration, SeriesRegistrationRequest } from '@/types/series'

import { backend } from './activeBackend'

export function searchSeries(query: string): Promise<Series[]> {
  return backend.searchSeries(query)
}

export function registerSeries(request: SeriesRegistrationRequest): Promise<SeriesRegistration> {
  return backend.registerSeries(request)
}
