/** Tells the style sheet how the book being opened or closed stands, to move it accordingly. */

export type OpeningDirection = 'open' | 'close'

/** The book that moves between the two screens, on the one that is up. */
function movingBook(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[style*="view-transition-name: book"]')
}

/** Without the book on this screen there is nothing to turn. */
export function markOpening(direction: OpeningDirection) {
  const book = movingBook()
  if (book) {
    const shape = book.closest<HTMLElement>('[data-shape]')?.dataset.shape ?? 'cover'
    document.documentElement.dataset.book = `${direction}-${shape}`
  }
}

export function clearOpening() {
  delete document.documentElement.dataset.book
}
