import type { CoverTones } from '@/types/coverTones'

import { backend } from './activeBackend'

export function getCoverTones(): Promise<CoverTones> {
  return backend.getCoverTones()
}

export function chooseCoverTones(selected: string[]): Promise<CoverTones> {
  return backend.chooseCoverTones(selected)
}

export function applyCoverTones(): Promise<void> {
  return backend.applyCoverTones()
}
