import { ref, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'
import { listCopies } from '@/api/copiesApi'
import type { CopyListItem, Listing } from '@/types/copy'

import { holdScreen } from './motion'

/** One page of the collection, or of a search in it. */
export function useCopies() {
  const copies = shallowRef<CopyListItem[]>([])
  const total = ref(0)
  const totalPages = ref(0)
  const isLoading = ref(false)
  const errorMessage = ref<string | null>(null)

  // Answers of a previous search are ignored when they arrive late
  let currentSearch = 0

  async function fetchPage(query: string, number: number, listing?: Listing) {
    const search = ++currentSearch
    isLoading.value = true
    errorMessage.value = null
    try {
      const page = await listCopies(number, query, listing)
      if (search !== currentSearch) {
        return
      }
      copies.value = page.items
      total.value = page.totalElements
      totalPages.value = page.totalPages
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

  /** What was on the screen goes away until the asked page arrives; the first one is zero. */
  function load(query = '', { page = 0, listing }: { page?: number; listing?: Listing } = {}) {
    copies.value = []
    total.value = 0
    totalPages.value = 0
    return holdScreen(fetchPage(query, page, listing))
  }

  return { copies, total, totalPages, isLoading, errorMessage, load }
}
