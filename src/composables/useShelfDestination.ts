import { ref, watch } from 'vue'

import { getShelf, listShelves } from '@/api/shelvesApi'

import { useGrowingOptions } from './useGrowingOptions'
import { useLoaded } from './useLoaded'

/** Choosing a level of a shelf to put books on. */
export function useShelfDestination(initialShelfId: number | null, initialRowId: number | null) {
  const {
    options: shelves,
    hasMore: hasMoreShelves,
    errorMessage: loadError,
    start: loadShelves,
    more: moreShelves,
    include,
  } = useGrowingOptions(listShelves, getShelf)
  const shelfId = ref(initialShelfId)
  const rowId = ref(initialRowId)
  const { value: shelf, load: loadShelf } = useLoaded(() => getShelf(shelfId.value!))

  /** Rows of the chosen shelf: the first one is chosen while the previous choice does not exist. */
  async function chooseShelf() {
    if (!shelfId.value) {
      rowId.value = null
      return
    }
    await loadShelf()
    const rows = shelf.value?.rows ?? []
    if (!rows.some((row) => row.id === rowId.value)) {
      rowId.value = rows[0]?.id ?? null
    }
  }

  async function start() {
    await loadShelves()
    shelfId.value ??= shelves.value?.[0]?.id ?? null
    if (shelfId.value) {
      await include(shelfId.value)
    }
    await chooseShelf()
  }

  watch(shelfId, () => {
    rowId.value = null
    void chooseShelf()
  })

  return { shelves, hasMoreShelves, moreShelves, shelf, shelfId, rowId, loadError, start }
}
