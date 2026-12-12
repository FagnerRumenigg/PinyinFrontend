import { onBeforeUnmount, onMounted } from 'vue'

/** How close to the top or the bottom of the window the scrolling starts. */
const EDGE = 120
/** Pixels scrolled at each movement of the drag, right at the border. */
const FASTEST = 28

/** Scrolls the page along with something being dragged, faster the closer it is to the border. */
export function useEdgeScroll(isDragging: () => boolean) {
  function follow(event: DragEvent) {
    if (!isDragging()) {
      return
    }
    const overTop = Math.max(0, EDGE - event.clientY)
    const overBottom = Math.max(0, event.clientY - (window.innerHeight - EDGE))
    const depth = overBottom - overTop
    if (depth) {
      window.scrollBy(0, Math.round((depth / EDGE) * FASTEST))
    }
  }

  // The browser repeats dragover while the pointer rests, so the scrolling goes on
  onMounted(() => window.addEventListener('dragover', follow))
  onBeforeUnmount(() => window.removeEventListener('dragover', follow))
}
