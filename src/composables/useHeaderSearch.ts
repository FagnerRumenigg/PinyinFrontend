import { onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { filtersInAddress, libraryLocation, searchTerm } from '@/router/search'

const TYPING_PAUSE_MS = 300

/** Keeps the search field and the address in step, searching after a pause in the typing. */
export function useHeaderSearch() {
  const route = useRoute()
  const router = useRouter()
  const text = ref('')
  let timer: ReturnType<typeof setTimeout> | undefined

  function searchNow() {
    clearTimeout(timer)
    const isRefining = searchTerm(route.query) !== ''
    if (route.name !== 'library' && !text.value.trim()) {
      return
    }
    // Only the first search adds to the history; refining it replaces the entry
    const location = libraryLocation(text.value, 1, filtersInAddress(route.query))
    return isRefining ? router.replace(location) : router.push(location)
  }

  function searchAfterPause() {
    clearTimeout(timer)
    timer = setTimeout(searchNow, TYPING_PAUSE_MS)
  }

  // Leaving the screen drops a search that has not started yet
  watch(
    () => route.fullPath,
    () => {
      clearTimeout(timer)
      text.value = searchTerm(route.query)
    },
    { immediate: true },
  )
  onBeforeUnmount(() => clearTimeout(timer))

  return { text, searchNow, searchAfterPause }
}
