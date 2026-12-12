import type { CopySummary } from '@/types/copy'
import type { ShelfLayout, ShelfRow } from '@/types/shelf'

/** Where a book goes on a level. Places are counted from 0, without the book being moved. */
export type Destination =
  /** Among the books of the level, standing side by side */
  | { index: number }
  /** Inside a pile, counted from its top */
  | { pile: number; index: number }
  /** A pile of its own, before the pile given */
  | { newPile: number }

/** The piles of a level, from left to right, each from its top. */
export function pilesOf(copies: CopySummary[]): CopySummary[][] {
  const piles: CopySummary[][] = []
  for (const copy of copies) {
    const last = piles[piles.length - 1]
    if (copy.startsPile || !last) {
      piles.push([copy])
    } else {
      last.push(copy)
    }
  }
  return piles
}

function rowLayout(rowId: number, piles: number[][]) {
  const kept = piles.filter((pile) => pile.length)
  return { rowId, copyIds: kept.flat(), pileStarts: kept.map((pile) => pile[0]!) }
}

function idPiles(row: ShelfRow): number[][] {
  return pilesOf(row.copies).map((pile) => pile.map((copy) => copy.id))
}

/** The arrangement the shelf has now. */
export function layoutOf(rows: ShelfRow[]): ShelfLayout {
  return { rows: rows.map((row) => rowLayout(row.id, idPiles(row))) }
}

/** A book standing side by side joins the pile of the book before it. */
function insert(piles: number[][], copyId: number, destination: Destination) {
  if ('newPile' in destination) {
    piles.splice(destination.newPile, 0, [copyId])
  } else if ('pile' in destination) {
    piles[destination.pile]!.splice(destination.index, 0, copyId)
  } else {
    let index = destination.index
    const pile = piles.find((candidate) => {
      if (index <= candidate.length) {
        return true
      }
      index -= candidate.length
      return false
    })
    if (pile) {
      pile.splice(index, 0, copyId)
    } else {
      piles.push([copyId])
    }
  }
}

function sameOrder(one: ShelfLayout, other: ShelfLayout): boolean {
  return one.rows.every(
    (row, position) => String(row.copyIds) === String(other.rows[position]?.copyIds),
  )
}

/** How the shelf is after moving a copy to a level. */
export function layoutMoving(
  rows: ShelfRow[],
  copyId: number,
  targetRowId: number,
  destination: Destination,
): ShelfLayout {
  const moved = {
    rows: rows.map((row) => {
      const piles = idPiles(row).map((pile) => pile.filter((id) => id !== copyId))
      if (row.id === targetRowId) {
        insert(piles, copyId, destination)
      }
      return rowLayout(row.id, piles)
    }),
  }
  // A book put back where it stood does not undo the piles around it
  const current = layoutOf(rows)
  return 'index' in destination && !('pile' in destination) && sameOrder(moved, current)
    ? current
    : moved
}

/** How the shelf is when a pile begins, or stops beginning, at a copy. */
export function layoutPiling(rows: ShelfRow[], copyId: number, startsPile: boolean): ShelfLayout {
  return layoutOf(
    rows.map((row) => ({
      ...row,
      copies: row.copies.map((copy) => (copy.id === copyId ? { ...copy, startsPile } : copy)),
    })),
  )
}

/** True when the layout leaves every copy where it already is. */
export function sameLayout(rows: ShelfRow[], layout: ShelfLayout): boolean {
  return JSON.stringify(layoutOf(rows)) === JSON.stringify(layout)
}
