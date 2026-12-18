import type { Appearance } from '@/types/appearance'

import { backend } from './activeBackend'

export function getAppearance(): Promise<Appearance> {
  return backend.getAppearance()
}

export function saveAppearance(appearance: Appearance): Promise<Appearance> {
  return backend.saveAppearance(appearance)
}

/** Back to the standard look, with no color changed. */
export function restoreAppearance(): Promise<Appearance> {
  return backend.restoreAppearance()
}
