import { computed, ref, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'

import { attempt } from './attempt'
import { holdScreen } from './motion'

export interface Named {
  id: number
  name: string
}

/** The options of a select: a page of them, and more as they are asked for. */
export function useGrowingOptions(
  fetchPage: (index: number) => Promise<{ items: Named[]; totalPages: number }>,
  find: (id: number) => Promise<Named>,
) {
  const loaded = shallowRef<Named[] | null>(null)
  /** The chosen one, when it is in a page that was not asked for */
  const chosen = shallowRef<Named | null>(null)
  const loadedPages = ref(0)
  const totalPages = ref(0)
  const errorMessage = ref<string | null>(null)
  let isLoading = false

  /** null until the first page arrives */
  const options = computed(() => {
    const extra = chosen.value
    if (!loaded.value || !extra || loaded.value.some(({ id }) => id === extra.id)) {
      return loaded.value
    }
    return [...loaded.value, extra]
  })
  const hasMore = computed(() => loadedPages.value < totalPages.value)

  async function fetchNext() {
    const page = await fetchPage(loadedPages.value)
    loaded.value = [...(loaded.value ?? []), ...page.items]
    totalPages.value = page.totalPages
    loadedPages.value += 1
  }

  async function more() {
    if (isLoading) {
      return
    }
    isLoading = true
    await holdScreen(attempt(errorMessage, fetchNext))
    isLoading = false
  }

  function start() {
    loaded.value = null
    loadedPages.value = 0
    return more()
  }

  /** Makes sure that this one is among the options, even if it is far down the list. */
  async function include(id: number) {
    if (options.value?.some((option) => option.id === id)) {
      return
    }
    try {
      chosen.value = await find(id)
    } catch (error) {
      // One that no longer exists is only not offered
      if (!(error instanceof ApiError)) {
        throw error
      }
    }
  }

  return { options, hasMore, errorMessage, start, more, include }
}
