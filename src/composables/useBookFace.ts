import { remembered } from './remembered'

/** How the books are on the furniture: front cover, standing spine or lying in piles. */
export type BookFace = 'cover' | 'spine' | 'pile'

export function useBookFace() {
  return remembered<BookFace>('shelfBookFace', ['cover', 'spine', 'pile'])
}
