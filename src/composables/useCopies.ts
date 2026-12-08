import { computed, ref, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'
import { listCopies } from '@/api/copiesApi'
import type { CopySummary } from '@/types/copy'

/** The collection, loaded one page at a time. */
export function useCopies() {
  const copies = shallowRef<CopySummary[]>([])
  const total = ref(0)
  const loadedPages = ref(0)
  const totalPages = ref(0)
  const isLoading = ref(false)
  const errorMessage = ref<string | null>(null)

  const hasMore = computed(() => loadedPages.value < totalPages.value)

  /** Starts over from the first page. */
  function load() {
    loadedPages.value = 0
    copies.value = []
    return fetchNextPage()
  }

  async function fetchNextPage() {
    if (isLoading.value) {
      return
    }
    isLoading.value = true
    errorMessage.value = null
    try {
      const page = await listCopies(loadedPages.value)
      copies.value = [...copies.value, ...page.items]
      total.value = page.totalElements
      totalPages.value = page.totalPages
      loadedPages.value += 1
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
      errorMessage.value = error.message
    } finally {
      isLoading.value = false
    }
  }

  return { copies, total, hasMore, isLoading, errorMessage, load, loadMore: fetchNextPage }
}
