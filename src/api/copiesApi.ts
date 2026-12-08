import type { Copy, CopyPage, CopyRequest } from '@/types/copy'

import { getJson, postJson } from './httpClient'

export function listCopies(): Promise<CopyPage> {
  return getJson<CopyPage>('/copies')
}

export function createCopy(request: CopyRequest): Promise<Copy> {
  return postJson<Copy>('/copies', request)
}
