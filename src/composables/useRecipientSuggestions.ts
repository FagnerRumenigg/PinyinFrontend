import { computed, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'
import { suggestRecipients } from '@/api/loansApi'

/**
 * Names already used in loans. They are only a help: if they cannot be loaded, the field
 * remains a plain text one.
 */
export function useRecipientSuggestions(typed: () => string) {
  const names = shallowRef<string[]>([])
  let latestRequest = 0

  // Once the field holds a saved name the choice is made, and the browser must close the list
  const options = computed(() => (names.value.includes(typed()) ? [] : names.value))

  async function suggest() {
    const request = ++latestRequest
    let found: string[] = []
    try {
      found = await suggestRecipients(typed())
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
    }
    if (request === latestRequest) {
      names.value = found
    }
  }

  return { options, suggest }
}
