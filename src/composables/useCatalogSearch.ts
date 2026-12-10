import { ref, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'
import { findInCatalog, searchCatalog } from '@/api/catalogApi'
import type { CatalogEdition } from '@/types/catalog'

const ISBN = /^(\d{9}[\dX]|\d{13})$/i

export function isIsbn(term: string): boolean {
  return ISBN.test(term.replace(/[\s-]/g, ''))
}

/** A search of the catalog, by ISBN or by title depending on what was typed. */
export function useCatalogSearch() {
  const term = ref('')
  /** What the results on screen are about */
  const searched = ref('')
  const results = shallowRef<CatalogEdition[] | null>(null)
  const isSearching = ref(false)
  const hasFailed = ref(false)
  /** Something wrong with what was typed, as opposed to with the catalog */
  const termError = ref<string | null>(null)

  async function search() {
    const query = term.value.trim()
    if (!query || isSearching.value) {
      return
    }
    searched.value = query
    results.value = null
    hasFailed.value = false
    termError.value = null
    isSearching.value = true
    try {
      results.value = await find(query)
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
      if (error.fields[0]) {
        termError.value = error.fields[0].message
      } else {
        hasFailed.value = true
      }
    } finally {
      isSearching.value = false
    }
  }

  async function find(query: string): Promise<CatalogEdition[]> {
    if (!isIsbn(query)) {
      return searchCatalog(query)
    }
    const edition = await findInCatalog(query)
    return edition ? [edition] : []
  }

  return { term, searched, results, isSearching, hasFailed, termError, search }
}
