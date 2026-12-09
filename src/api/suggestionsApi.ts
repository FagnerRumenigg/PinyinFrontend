import type { SuggestionField } from '@/types/suggestion'

import { backend } from './activeBackend'

export function suggestValues(field: SuggestionField, query: string): Promise<string[]> {
  return backend.suggestValues(field, query)
}
