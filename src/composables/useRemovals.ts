import { ref, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'
import { listRemovals } from '@/api/removalsApi'
import type { RemovalSearch, RemovedCopy } from '@/types/removal'

/** One page of the copies that left the collection. */
export function useRemovals() {
  const removals = shallowRef<RemovedCopy[]>([])
  const total = ref(0)
  const totalPages = ref(0)
  const isLoading = ref(false)
  const errorMessage = ref<string | null>(null)

  // Answers of a previous search are ignored when they arrive late
  let currentSearch = 0

  async function load(search: RemovalSearch) {
    const thisSearch = ++currentSearch
    isLoading.value = true
    errorMessage.value = null
    try {
      const page = await listRemovals(search)
      if (thisSearch !== currentSearch) {
        return
      }
      removals.value = page.items
      total.value = page.totalElements
      totalPages.value = page.totalPages
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
      if (thisSearch === currentSearch) {
        removals.value = []
        errorMessage.value = error.message
      }
    } finally {
      if (thisSearch === currentSearch) {
        isLoading.value = false
      }
    }
  }

  return { removals, total, totalPages, isLoading, errorMessage, load }
}
