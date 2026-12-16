import { ref } from 'vue'

/** The index, among the others, where what was dragged was let go. */
export type PlaceFinder = (container: Element, x: number, y: number, draggedId: number) => number

/** Dragging the elements of a list, marked with data-copy-id, to another place of it. */
export function useDragSort(place: PlaceFinder, move: (id: number, index: number) => void) {
  const draggedId = ref<number | null>(null)

  function start(event: DragEvent, id: number) {
    draggedId.value = id
    // Without data, some browsers do not start to drag
    event.dataTransfer?.setData('text/plain', String(id))
  }

  function over(event: DragEvent) {
    if (draggedId.value !== null) {
      event.preventDefault()
    }
  }

  function drop(event: DragEvent) {
    if (draggedId.value === null) {
      return
    }
    event.preventDefault()
    const container = event.currentTarget as Element
    move(draggedId.value, place(container, event.clientX, event.clientY, draggedId.value))
    draggedId.value = null
  }

  function end() {
    draggedId.value = null
  }

  return { draggedId, start, over, drop, end }
}
