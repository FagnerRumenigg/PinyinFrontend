import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

const NOT_DRAGGABLE = 'a, button, input, select, textarea, [data-no-drag]'

/** Lets the mouse drag a row of slides sideways, as a finger does on a touch screen. */
export function useSlideDrag(track: Ref<HTMLElement | null>, goTo: (index: number) => void) {
  const isDragging = ref(false)
  let startX = 0
  let startScroll = 0

  function begin(event: PointerEvent) {
    const element = track.value
    if (event.pointerType !== 'mouse' || event.button !== 0 || !element) {
      return
    }
    if ((event.target as HTMLElement).closest(NOT_DRAGGABLE)) {
      return
    }
    isDragging.value = true
    startX = event.clientX
    startScroll = element.scrollLeft
  }

  function move(event: PointerEvent) {
    if (isDragging.value && track.value) {
      track.value.scrollLeft = startScroll - (event.clientX - startX)
    }
  }

  function end() {
    const element = track.value
    if (!isDragging.value || !element) {
      return
    }
    isDragging.value = false
    goTo(Math.round(element.scrollLeft / element.clientWidth))
  }

  onMounted(() => {
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', end)
  })

  return { isDragging, begin }
}
