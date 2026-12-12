<script setup lang="ts">
import { ref } from 'vue'

import type { BookFace } from '@/composables/useBookFace'
import type { CopySummary } from '@/types/copy'

import ShelfBook from './ShelfBook.vue'

/** How close to a side of the shelf a dragged book makes it scroll, and how fast. */
const EDGE = 60
const SCROLL_STEP = 16

/** The books of one shelf level, in the order the user put them, with no limit: the plank scrolls. */
const props = defineProps<{
  copies: CopySummary[]
  label: string
  face: BookFace
  /** The book being dragged, from this level or from another of the same shelf */
  draggedId: number | null
}>()
const emit = defineEmits<{
  takeOut: [copy: CopySummary]
  dragStart: [copy: CopySummary]
  dragEnd: []
  /** Where the dragged book was let go, among the other books of this level */
  dropAt: [index: number]
  /** A book asked to go one place to the left (-1) or to the right (1) */
  step: [copy: CopySummary, delta: number]
  /** The right button asked for what can be done with a book */
  menu: [copy: CopySummary, x: number, y: number]
}>()

/** Where the dragged book would go; null while nothing is over this level. */
const dropIndex = ref<number | null>(null)

function others() {
  return props.copies.filter((copy) => copy.id !== props.draggedId)
}

/** The dragged book goes before the first one whose middle is to the right of the pointer. */
function indexAt(tray: HTMLElement, x: number) {
  const books = [...tray.querySelectorAll<HTMLElement>('[data-copy-id]')].filter(
    (book) => Number(book.dataset.copyId) !== props.draggedId,
  )
  const index = books.findIndex((book) => {
    const { left, width } = book.getBoundingClientRect()
    return x < left + width / 2
  })
  return index < 0 ? books.length : index
}

function over(event: DragEvent) {
  if (props.draggedId === null) {
    return
  }
  event.preventDefault()
  const tray = event.currentTarget as HTMLElement
  const { left, right } = tray.getBoundingClientRect()
  if (event.clientX < left + EDGE) {
    tray.scrollLeft -= SCROLL_STEP
  } else if (event.clientX > right - EDGE) {
    tray.scrollLeft += SCROLL_STEP
  }
  dropIndex.value = indexAt(tray, event.clientX)
}

function leave(event: DragEvent) {
  const tray = event.currentTarget as HTMLElement
  if (!tray.contains(event.relatedTarget as Node | null)) {
    dropIndex.value = null
  }
}

function drop(event: DragEvent) {
  if (props.draggedId === null) {
    return
  }
  event.preventDefault()
  emit('dropAt', indexAt(event.currentTarget as HTMLElement, event.clientX))
  dropIndex.value = null
}

function start(event: DragEvent, copy: CopySummary) {
  // Some browsers only start a drag that carries something
  event.dataTransfer?.setData('text/plain', copy.title)
  emit('dragStart', copy)
}

function end() {
  dropIndex.value = null
  emit('dragEnd')
}

/** A menu asked for by the keyboard may come without a place: it opens on the book. */
function askMenu(event: MouseEvent, copy: CopySummary) {
  if (event.clientX || event.clientY) {
    emit('menu', copy, event.clientX, event.clientY)
    return
  }
  const { left, top, width } = (event.currentTarget as HTMLElement).getBoundingClientRect()
  emit('menu', copy, left + width / 2, top + 60)
}

/** Which side of a book shows where the dragged one would go. */
function marker(copy: CopySummary) {
  if (dropIndex.value === null || props.draggedId === null) {
    return {}
  }
  const list = others()
  const position = list.findIndex((other) => other.id === copy.id)
  return {
    'drop-before': position === dropIndex.value,
    'drop-after': dropIndex.value === list.length && position === list.length - 1,
  }
}
</script>

<template>
  <div
    class="tray"
    :class="{ target: dropIndex !== null, spines: face === 'spine' }"
    data-no-drag
    role="region"
    :aria-label="label"
    tabindex="0"
    @dragover="over"
    @dragleave="leave"
    @drop="drop"
  >
    <ul class="row">
      <ShelfBook
        v-for="copy in copies"
        :key="copy.id"
        :copy="copy"
        :face="face"
        removable
        draggable="true"
        :data-copy-id="copy.id"
        :class="[marker(copy), { dragged: copy.id === draggedId }]"
        @remove="$emit('takeOut', copy)"
        @dragstart="start($event, copy)"
        @dragend="end"
        @contextmenu.prevent="askMenu($event, copy)"
        @keydown.alt.left.prevent="$emit('step', copy, -1)"
        @keydown.alt.right.prevent="$emit('step', copy, 1)"
      />
    </ul>
    <p v-if="!copies.length" class="empty" role="status">Prateleira vazia.</p>
  </div>
</template>

<style scoped>
.tray {
  --cover-width: 150px;
  --shelf-headroom: 40px;
  --plank-top: calc(var(--shelf-headroom) + var(--cover-width) * 1.5);
  --shelf-row: calc(var(--plank-top) + 52px);

  position: relative;
  height: var(--shelf-row);
  margin-top: 16px;
  overflow-x: auto;
  overflow-y: hidden;
  /* The plank stays in view while the books scroll over it */
  background: linear-gradient(
    to bottom,
    transparent 0 var(--plank-top),
    var(--color-wood-light) var(--plank-top) calc(var(--plank-top) + 4px),
    var(--color-wood) calc(var(--plank-top) + 4px) calc(var(--plank-top) + 18px),
    rgb(0 0 0 / 18%) calc(var(--plank-top) + 18px) calc(var(--plank-top) + 24px),
    transparent calc(var(--plank-top) + 24px)
  );
}

.tray.target {
  outline: 2px dashed var(--color-accent);
  outline-offset: -2px;
}

.row {
  display: flex;
  flex-wrap: nowrap;
  align-items: flex-start;
  width: max-content;
  min-width: 100%;
  list-style: none;
}

.row :deep(> li) {
  flex: none;
}

.row :deep(> li.dragged) {
  opacity: 0.4;
}

/* The line that shows where the dragged book goes */
.row :deep(> li.drop-before::before),
.row :deep(> li.drop-after::after) {
  content: '';
  position: absolute;
  top: var(--shelf-headroom);
  width: 4px;
  height: calc(var(--cover-width) * 1.5);
  border-radius: 2px;
  background: var(--color-accent);
}

.row :deep(> li.drop-before::before) {
  left: 3px;
}

.row :deep(> li.drop-after::after) {
  right: 3px;
}

.spines .row :deep(> li.drop-before::before) {
  left: -2px;
}

.spines .row :deep(> li.drop-after::after) {
  right: -2px;
}

/* The first and last books keep some distance from the sides of the furniture */
.spines .row {
  box-sizing: border-box;
  padding: 0 10px;
}

.empty {
  position: absolute;
  top: calc(var(--shelf-headroom) + 20px);
  left: 0;
  right: 0;
  font-style: italic;
  text-align: center;
  pointer-events: none;
}
</style>
