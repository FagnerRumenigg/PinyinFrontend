import { onBeforeUnmount, onMounted } from 'vue'

export function useEscapeKey(handler: () => void) {
  function onKeydown(event: KeyboardEvent) {
    // In the search field, Escape belongs to the field: it erases the text
    const isSearching = event.target instanceof HTMLInputElement && event.target.type === 'search'
    if (event.key === 'Escape' && !event.defaultPrevented && !isSearching) {
      handler()
    }
  }

  onMounted(() => window.addEventListener('keydown', onKeydown))
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
}
