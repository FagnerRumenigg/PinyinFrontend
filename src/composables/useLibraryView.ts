import { ref, watch } from 'vue'

import type { CopySort } from '@/types/copy'

export type LibraryMode = 'shelf' | 'list'

export const SORT_OPTIONS: { value: CopySort; label: string }[] = [
  { value: 'TITLE', label: 'Título: A–Z' },
  { value: 'TITLE_DESC', label: 'Título: Z–A' },
  { value: 'NEWEST', label: 'Adicionados recentemente' },
]

const MODE_KEY = 'libraryView'
const SORT_KEY = 'librarySort'

/** How the user likes to see the library, remembered between openings. */
export function useLibraryView() {
  const mode = remembered<LibraryMode>(MODE_KEY, ['shelf', 'list'])
  const sort = remembered<CopySort>(
    SORT_KEY,
    SORT_OPTIONS.map((option) => option.value),
  )
  return { mode, sort }
}

/** The first of the allowed values is used while nothing valid was saved. */
function remembered<Value extends string>(key: string, allowed: Value[]) {
  const saved = localStorage.getItem(key) as Value
  const value = ref(allowed.includes(saved) ? saved : allowed[0]!)
  watch(value, (chosen) => localStorage.setItem(key, chosen as string))
  return value
}
