import type { Copy, CopyPage, CopyRequest } from '@/types/copy'

import { getJson, postJson, putJson } from './httpClient'

export function listCopies(page = 0, query = ''): Promise<CopyPage> {
  const params = new URLSearchParams({ page: String(page) })
  if (query.trim()) {
    params.set('query', query.trim())
  }
  return getJson<CopyPage>(`/copies?${params}`)
}

export function createCopy(request: CopyRequest): Promise<Copy> {
  return postJson<Copy>('/copies', request)
}

export function getCopy(id: number): Promise<Copy> {
  return getJson<Copy>(`/copies/${id}`)
}

export function updateCopy(id: number, request: CopyRequest): Promise<Copy> {
  return putJson<Copy>(`/copies/${id}`, request)
}
