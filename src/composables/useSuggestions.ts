import { computed, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'

/** What stays as it is in the field, and the part being typed, which is what gets suggested. */
export interface TypedValue {
  kept: string
  part: string
}

export function wholeValue(text: string): TypedValue {
  return { kept: '', part: text }
}

/**
 * Values already saved, to be chosen instead of typed again. They are only a help: if they
 * cannot be loaded, the field remains a plain text one.
 */
export function useSuggestions(
  typed: () => TypedValue,
  find: (query: string) => Promise<string[]>,
) {
  const values = shallowRef<string[]>([])
  let latestRequest = 0

  // Once the field holds a saved value the choice is made, and the browser must close the list
  const options = computed(() => {
    const { kept, part } = typed()
    return values.value.includes(part) ? [] : values.value.map((value) => kept + value)
  })

  async function suggest() {
    const request = ++latestRequest
    let found: string[] = []
    try {
      found = await find(typed().part)
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
    }
    if (request === latestRequest) {
      values.value = found
    }
  }

  return { options, suggest }
}
