import { onBeforeUnmount, ref } from 'vue'

const TYPING_PAUSE_MS = 300

/** A search field that searches when the typing pauses. */
export function useTypedTerm(search: (term: string) => void) {
  const term = ref('')
  let timer: ReturnType<typeof setTimeout> | undefined

  function searchAfterPause() {
    clearTimeout(timer)
    timer = setTimeout(() => search(term.value), TYPING_PAUSE_MS)
  }
  onBeforeUnmount(() => clearTimeout(timer))

  /** Takes the term of the address, unless it is what is being typed. */
  function follow(applied: string) {
    if (term.value.trim() !== applied.trim()) {
      term.value = applied
    }
  }

  return { term, searchAfterPause, follow }
}
