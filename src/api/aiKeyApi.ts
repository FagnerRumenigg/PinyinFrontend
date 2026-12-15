import type { AiKeyStatus } from '@/types/aiKey'

import { backend } from './activeBackend'

export function getAiKeyStatus(): Promise<AiKeyStatus> {
  return backend.getAiKeyStatus()
}

export function saveAiKey(apiKey: string): Promise<AiKeyStatus> {
  return backend.saveAiKey(apiKey)
}

export function removeAiKey(): Promise<void> {
  return backend.removeAiKey()
}
