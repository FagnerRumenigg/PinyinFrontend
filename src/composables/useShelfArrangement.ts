import { nextTick, ref } from 'vue'

import { arrangeShelf } from '@/api/shelvesApi'
import type { CopySummary } from '@/types/copy'
import type { ShelfDetail, ShelfLayout, ShelfRow } from '@/types/shelf'

import { layoutMoving, sameLayout } from './shelfLayout'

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

  async function dropAt(row: ShelfRow, index: number) {
    const copyId = draggedId.value
    draggedId.value = null
    if (copyId !== null) {
      await apply(layoutMoving(shelf().rows, copyId, row.id, index))
    }
  }

  /** One place to the left or to the right; the book keeps the focus to be moved again. */
  async function step(row: ShelfRow, copy: CopySummary, delta: number, root: HTMLElement | null) {
    const index = row.copies.findIndex((other) => other.id === copy.id) + delta
    if (index < 0 || index >= row.copies.length) {
      return
    }
    await apply(layoutMoving(shelf().rows, copy.id, row.id, index))
    await nextTick()
    root?.querySelector<HTMLElement>(`[data-copy-id="${copy.id}"] a`)?.focus()
  }

  return { draggedId, dropAt, step }
}
