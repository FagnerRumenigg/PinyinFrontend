import { ref } from 'vue'

import { holdScreen } from './motion'
import { usePagedList } from './usePagedList'

interface Page<Item> {
  items: Item[]
  totalElements: number
  totalPages: number
}

/** A list turned page by page on the screen itself, without changing the address. */
export function useNumberedPages<Item>(fetch: (index: number) => Promise<Page<Item>>) {
  const { items, total, totalPages, isLoading, errorMessage, load } = usePagedList(fetch)
  /** Starts at one, as the reader counts */
  const page = ref(1)

  function show(number: number) {
    page.value = number
    return holdScreen(load(number - 1))
  }

  return { items, total, totalPages, isLoading, errorMessage, page, show }
}
