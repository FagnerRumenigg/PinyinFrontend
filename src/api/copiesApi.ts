import type { Copy, CopyPage, CopyRequest } from '@/types/copy'

import { getJson, postJson } from './httpClient'

export function listCopies(page = 0): Promise<CopyPage> {
  return getJson<CopyPage>(`/copies?page=${page}`)
}

export function createCopy(request: CopyRequest): Promise<Copy> {
  return postJson<Copy>('/copies', request)
}
