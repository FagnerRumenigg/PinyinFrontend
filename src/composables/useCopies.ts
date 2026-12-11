import { computed, ref, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'
import { listCopies } from '@/api/copiesApi'
import type { CopyListItem, Listing } from '@/types/copy'

import { holdScreen } from './motion'

/** The collection, or a search in it, loaded one page at a time. */
export function useCopies() {
  const copies = shallowRef<CopyListItem[]>([])
  const total = ref(0)
  const loadedPages = ref(0)
  const totalPages = ref(0)
  const isLoading = ref(false)
  const errorMessage = ref<string | null>(null)

  const hasMore = computed(() => loadedPages.value < totalPages.value)

  let currentQuery = ''
  let currentListing: Listing | undefined
  // Answers of a previous search are ignored when they arrive late
  let currentSearch = 0

  /** Starts over, from the first page unless another one is asked for. */
  function load(query = '', { page = 0, listing }: { page?: number; listing?: Listing } = {}) {
    currentQuery = query
    currentListing = listing
    currentSearch += 1
    loadedPages.value = page
    total.value = 0
    totalPages.value = 0
    copies.value = []
    isLoading.value = false
    return holdScreen(fetchNextPage())
  }

  async function fetchNextPage() {
    if (isLoading.value) {
      return
    }
    const search = currentSearch
    isLoading.value = true
    errorMessage.value = null
    try {
      const page = await listCopies(loadedPages.value, currentQuery, currentListing)
      if (search !== currentSearch) {
        return
      }
      copies.value = [...copies.value, ...page.items]
      total.value = page.totalElements
      totalPages.value = page.totalPages
      loadedPages.value += 1
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
      if (search === currentSearch) {
        errorMessage.value = error.message
      }
    } finally {
      if (search === currentSearch) {
        isLoading.value = false
      }
    }
  }

  return {
    copies,
    total,
    totalPages,
    hasMore,
    isLoading,
    errorMessage,
    load,
    loadMore: fetchNextPage,
  }
}
