import type { ShelfLayout, ShelfRow } from '@/types/shelf'

/**
 * How the shelf is after moving a copy to a level. The index is the place among the other copies of
 * that level, from 0.
 */
export function layoutMoving(
  rows: ShelfRow[],
  copyId: number,
  targetRowId: number,
  index: number,
): ShelfLayout {
  return {
    rows: rows.map((row) => {
      const others = row.copies.map((copy) => copy.id).filter((id) => id !== copyId)
      if (row.id === targetRowId) {
        others.splice(index, 0, copyId)
      }
      return { rowId: row.id, copyIds: others }
    }),
  }
}

/** True when the layout leaves every copy where it already is. */
export function sameLayout(rows: ShelfRow[], layout: ShelfLayout): boolean {
  return rows.every(
    (row, position) =>
      String(row.copies.map((copy) => copy.id)) === String(layout.rows[position]?.copyIds),
  )
}
