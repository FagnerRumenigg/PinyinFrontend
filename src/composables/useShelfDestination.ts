import { ref, watch } from 'vue'

import { getShelf, listShelves } from '@/api/shelvesApi'

import { useLoaded } from './useLoaded'

/** Choosing a level of a shelf to put books on. */
export function useShelfDestination(initialShelfId: number | null, initialRowId: number | null) {
  const { value: shelves, errorMessage: loadError, load } = useLoaded(listShelves)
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
    await load()
    shelfId.value ??= shelves.value?.[0]?.id ?? null
    await chooseShelf()
  }

  watch(shelfId, () => {
    rowId.value = null
    void chooseShelf()
  })

  return { shelves, shelf, shelfId, rowId, loadError, start }
}
