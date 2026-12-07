import type { CopyPage } from '@/types/copy'

import { getJson } from './httpClient'

export function listCopies(): Promise<CopyPage> {
  return getJson<CopyPage>('/copies')
}
