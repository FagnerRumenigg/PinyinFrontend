import type { CoverTones, CustomTone, CustomTonePage } from '@/types/coverTones'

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

export function getCustomTones(page: number, size: number): Promise<CustomTonePage> {
  return backend.getCustomTones(page, size)
}

export function saveCustomTone(color: string): Promise<CustomTone> {
  return backend.saveCustomTone(color)
}

export function deleteCustomTone(id: number): Promise<void> {
  return backend.deleteCustomTone(id)
}
