import { ref, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'

interface Page<Item> {
  items: Item[]
  totalElements: number
  totalPages: number
}

/** One page of a search, whatever is being listed. */
export function usePagedList<Search, Item>(list: (search: Search) => Promise<Page<Item>>) {
  const items = shallowRef<Item[]>([])
  const total = ref(0)
  const totalPages = ref(0)
  const isLoading = ref(false)
  const errorMessage = ref<string | null>(null)

  // Answers of a previous search are ignored when they arrive late
  let currentSearch = 0

  async function load(search: Search) {
    const thisSearch = ++currentSearch
    isLoading.value = true
    errorMessage.value = null
    try {
      const page = await list(search)
      if (thisSearch !== currentSearch) {
        return
      }
      items.value = page.items
      total.value = page.totalElements
      totalPages.value = page.totalPages
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
      if (thisSearch === currentSearch) {
        items.value = []
        errorMessage.value = error.message
      }
    } finally {
      if (thisSearch === currentSearch) {
        isLoading.value = false
      }
    }
  }

  return { items, total, totalPages, isLoading, errorMessage, load }
}
