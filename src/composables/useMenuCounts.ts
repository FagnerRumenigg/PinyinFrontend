import { readonly, ref } from 'vue'

import { ApiError } from '@/api/ApiError'
import { listCopies } from '@/api/copiesApi'
import { listLoans } from '@/api/loansApi'

const library = ref<number | null>(null)
const loans = ref<number | null>(null)

/** Only the total of a page of one item is wanted; a failure leaves the number out of the menu. */
async function totalOf(ask: () => Promise<{ totalElements: number }>): Promise<number | null> {
  try {
    return (await ask()).totalElements
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error
    }
    return null
  }
}

/** The numbers shown beside the menu: the books of the library and the loans still open. */
export function useMenuCounts() {
  async function refresh() {
    ;[library.value, loans.value] = await Promise.all([
      totalOf(() => listCopies(0, '', { sort: 'SHELF', size: 1 })),
      totalOf(() => listLoans({ page: 0, query: '', status: null, size: 1 })),
    ])
  }

  return { library: readonly(library), loans: readonly(loans), refresh }
}
