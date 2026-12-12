import { remembered } from './remembered'

/** How the books stand on the furniture: showing the front cover or the spine. */
export type BookFace = 'cover' | 'spine'

export function useBookFace() {
  return remembered<BookFace>('shelfBookFace', ['cover', 'spine'])
}
