import { nextTick, ref } from 'vue'

import { arrangeShelf } from '@/api/shelvesApi'
import type { CopySummary } from '@/types/copy'
import type { ShelfDetail, ShelfLayout, ShelfRow } from '@/types/shelf'

import { layoutMoving, layoutPiling, sameLayout, type Destination } from './shelfLayout'

/** Moving books by hand inside one shelf, by dragging them or with the keyboard. */
export function useShelfArrangement(
  shelf: () => ShelfDetail,
  send: (action: () => Promise<ShelfDetail>) => Promise<unknown>,
) {
  const draggedId = ref<number | null>(null)

  async function apply(layout: ShelfLayout) {
    const { id, rows } = shelf()
    if (!sameLayout(rows, layout)) {
      await send(() => arrangeShelf(id, layout))
    }
  }

  async function dropAt(row: ShelfRow, destination: Destination) {
    const copyId = draggedId.value
    draggedId.value = null
    if (copyId !== null) {
      await apply(layoutMoving(shelf().rows, copyId, row.id, destination))
    }
  }

  /** One place back or forward in the order; the book keeps the focus to be moved again. */
  async function step(row: ShelfRow, copy: CopySummary, delta: number, root: HTMLElement | null) {
    const index = row.copies.findIndex((other) => other.id === copy.id) + delta
    if (index < 0 || index >= row.copies.length) {
      return
    }
    await apply(layoutMoving(shelf().rows, copy.id, row.id, { index }))
    await nextTick()
    root?.querySelector<HTMLElement>(`[data-copy-id="${copy.id}"] a`)?.focus()
  }

  /** Starts a pile at the book, or joins it to the pile on its left. */
  function setPileStart(copy: CopySummary, startsPile: boolean) {
    return apply(layoutPiling(shelf().rows, copy.id, startsPile))
  }

  return { draggedId, dropAt, step, setPileStart }
}
