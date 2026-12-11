import { ref } from 'vue'

const featured = ref<number | null>(null)

/** The book being opened or closed, which moves between the two screens. */
export function featureBook(copyId: number | null) {
  featured.value = copyId
}

/** The name that links the cover of this copy on one screen to its cover on the next. */
export function bookTransitionName(copyId: number): string | undefined {
  return featured.value === copyId ? 'book' : undefined
}
