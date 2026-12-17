/** Reading, from what is on the screen, where a dragged book was let go. */

import type { Destination } from './shelfLayout'

/** The books of the element, without the one being dragged. */
function booksIn(element: Element, draggedId: number) {
  return [...element.querySelectorAll<HTMLElement>('[data-copy-id]')].filter(
    (book) => Number(book.dataset.copyId) !== draggedId,
  )
}

/** A pile is one column, or several side by side where it holds boxes. */
function columnsIn(pile: HTMLElement): HTMLElement[] {
  const columns = [...pile.querySelectorAll<HTMLElement>('[data-column]')]
  return columns.length ? columns : [pile]
}

/** Standing side by side: before the first one whose middle is to the right of the pointer. */
export function placeInLine(tray: HTMLElement, x: number, draggedId: number): Destination {
  const books = booksIn(tray, draggedId)
  const index = books.findIndex((book) => {
    const { left, width } = book.getBoundingClientRect()
    return x < left + width / 2
  })
  return { index: index < 0 ? books.length : index }
}

/** Over a pile the book goes into it; between piles, or past the last, it starts its own. */
export function placeInPiles(
  tray: HTMLElement,
  x: number,
  y: number,
  draggedId: number,
): Destination {
  const piles = [...tray.querySelectorAll<HTMLElement>('[data-pile]')]
  const over = piles.findIndex((pile) => {
    const { left, right } = pile.getBoundingClientRect()
    return x >= left && x <= right
  })
  if (over < 0) {
    const before = piles.filter((pile) => {
      const { left, width } = pile.getBoundingClientRect()
      return left + width / 2 < x
    })
    return { newPile: before.length }
  }
  // The pile is read from its top: column after column, each from its top
  const columns = columnsIn(piles[over]!)
  const found = columns.findIndex((column) => x <= column.getBoundingClientRect().right)
  const current = found < 0 ? columns.length - 1 : found
  const booksBefore = columns
    .slice(0, current)
    .reduce((total, column) => total + booksIn(column, draggedId).length, 0)
  const above = booksIn(columns[current]!, draggedId).filter((book) => {
    const { top, height } = book.getBoundingClientRect()
    return top + height / 2 < y
  })
  return { pile: over, index: booksBefore + above.length }
}

/** Side by side in several lines: before the first one after the pointer, reading line by line. */
export function placeInGrid(grid: Element, x: number, y: number, draggedId: number): number {
  const books = booksIn(grid, draggedId)
  const index = books.findIndex((book) => {
    const { left, width, top, bottom } = book.getBoundingClientRect()
    return y < top || (y < bottom && x < left + width / 2)
  })
  return index < 0 ? books.length : index
}

/** One under the other: before the first one whose middle is below the pointer. */
export function placeInColumn(column: Element, _x: number, y: number, draggedId: number): number {
  const rows = booksIn(column, draggedId)
  const index = rows.findIndex((row) => {
    const { top, height } = row.getBoundingClientRect()
    return y < top + height / 2
  })
  return index < 0 ? rows.length : index
}
