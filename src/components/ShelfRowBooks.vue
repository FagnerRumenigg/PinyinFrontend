<script setup lang="ts">
import { computed, ref } from 'vue'

import { placeInLine, placeInPiles } from '@/composables/dropPlace'
import {
  columnsOf,
  groupBySeries,
  isCollection,
  type ShelfEntry,
} from '@/composables/groupBySeries'
import { pilesOf, type Destination } from '@/composables/shelfLayout'
import type { BookFace } from '@/composables/useBookFace'
import type { CopySummary } from '@/types/copy'

import SeriesBox from './SeriesBox.vue'
import ShelfBook from './ShelfBook.vue'

/** How close to a side of the shelf a dragged book makes it scroll, and how fast. */
const EDGE = 60
const SCROLL_STEP = 16
/** What a box adds to the height of a column, counted in lying books. */
const BOX_IN_BOOKS = 1.5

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
  dropAt: [destination: Destination]
  /** A book asked to go one place back (-1) or forward (1) in the order */
  step: [copy: CopySummary, delta: number]
  /** The right button asked for what can be done with a book */
  menu: [copy: CopySummary, x: number, y: number]
}>()

const isPiled = computed(() => props.face === 'pile')
/** Lying books make piles; standing ones are all in a single line. */
const groups = computed(() => (isPiled.value ? pilesOf(props.copies) : [props.copies]))
/** A pile is made of columns: a collection in a box is one, the books outside boxes are another. */
const tallestColumn = computed(() =>
  Math.max(1, ...groups.value.flatMap(columnsIn).map(heightInBooks)),
)

function columnsIn(pile: CopySummary[]): ShelfEntry[][] {
  return columnsOf(groupBySeries(pile))
}

function heightInBooks(column: ShelfEntry[]): number {
  const copies = column.reduce((total, entry) => total + entry.copies.length, 0)
  return copies + BOX_IN_BOOKS * column.filter(isCollection).length
}

/** Where the dragged book would go; null while nothing is over this level. */
const target = ref<Destination | null>(null)

function destinationOf(event: DragEvent): Destination {
  const tray = event.currentTarget as HTMLElement
  return isPiled.value
    ? placeInPiles(tray, event.clientX, event.clientY, props.draggedId!)
    : placeInLine(tray, event.clientX, props.draggedId!)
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
  target.value = destinationOf(event)
}

function leave(event: DragEvent) {
  const tray = event.currentTarget as HTMLElement
  if (!tray.contains(event.relatedTarget as Node | null)) {
    target.value = null
  }
}

function drop(event: DragEvent) {
  if (props.draggedId === null) {
    return
  }
  event.preventDefault()
  emit('dropAt', destinationOf(event))
  target.value = null
}

function start(event: DragEvent, copy: CopySummary) {
  // Some browsers only start a drag that carries something
  event.dataTransfer?.setData('text/plain', copy.title)
  emit('dragStart', copy)
}

function end() {
  target.value = null
  emit('dragEnd')
}

/** A menu asked for by the keyboard may come without a place: it opens on the book. */
function askMenu(event: MouseEvent, copy: CopySummary) {
  if (event.clientX || event.clientY) {
    emit('menu', copy, event.clientX, event.clientY)
    return
  }
  const book = (event.currentTarget as HTMLElement).getBoundingClientRect()
  emit('menu', copy, book.left + book.width / 2, book.top + book.height / 2)
}

/** Keyboard moves go up and down only where the books are one above the other. */
function stepInPile(copy: CopySummary, delta: number) {
  if (isPiled.value) {
    emit('step', copy, delta)
  }
}

/** Which side of a book shows where the dragged one would go. */
function marker(copy: CopySummary, group: CopySummary[], pile: number) {
  const place = target.value
  if (!place || 'newPile' in place || ('pile' in place && place.pile !== pile)) {
    return {}
  }
  const others = group.filter((other) => other.id !== props.draggedId)
  const position = others.findIndex((other) => other.id === copy.id)
  return {
    'drop-before': position === place.index,
    'drop-after': place.index === others.length && position === others.length - 1,
  }
}

/** Where a pile of its own would open. */
function pileMarker(pile: number) {
  const place = target.value
  if (!place || !('newPile' in place)) {
    return {}
  }
  return {
    'new-before': place.newPile === pile,
    'new-after': place.newPile === groups.value.length && pile === groups.value.length - 1,
  }
}
</script>

<template>
  <div
    class="tray"
    :class="{ target: target !== null, spines: face === 'spine', piles: isPiled }"
    :style="isPiled ? { '--pile-books': tallestColumn } : undefined"
    data-no-drag
    role="region"
    :aria-label="label"
    tabindex="0"
    @dragover="over"
    @dragleave="leave"
    @drop="drop"
  >
    <ul class="row">
      <li
        v-for="(group, pile) in groups"
        :key="pile"
        class="group"
        :class="isPiled ? ['pile', pileMarker(pile)] : undefined"
        :data-pile="isPiled ? pile : undefined"
      >
        <div class="books">
          <ul
            v-for="column in columnsIn(group)"
            :key="column[0]!.copies[0]!.id"
            class="column"
            :data-column="isPiled ? '' : undefined"
          >
            <SeriesBox
              v-for="entry in column"
              :key="entry.copies[0]!.id"
              :copies="entry.copies"
              :is-boxed="isCollection(entry)"
            >
              <ShelfBook
                v-for="copy in entry.copies"
                :key="copy.id"
                :copy="copy"
                :face="face"
                removable
                draggable="true"
                :data-copy-id="copy.id"
                :class="[marker(copy, group, pile), { dragged: copy.id === draggedId }]"
                @remove="$emit('takeOut', copy)"
                @dragstart="start($event, copy)"
                @dragend="end"
                @contextmenu.prevent="askMenu($event, copy)"
                @keydown.alt.left.prevent="$emit('step', copy, -1)"
                @keydown.alt.right.prevent="$emit('step', copy, 1)"
                @keydown.alt.up.prevent="stepInPile(copy, -1)"
                @keydown.alt.down.prevent="stepInPile(copy, 1)"
              />
            </SeriesBox>
          </ul>
        </div>
      </li>
    </ul>
    <p v-if="!copies.length" class="empty" role="status">Prateleira vazia.</p>
  </div>
</template>

<style scoped>
.tray {
  --cover-width: 150px;
  --shelf-headroom: 74px;
  --books-height: calc(var(--cover-width) * 1.5);
  --plank-top: calc(var(--shelf-headroom) + var(--books-height));
  /* The plank goes below the books, with its front and its shadow */
  --shelf-row: calc(var(--plank-top) + 44px);
  /* How much of a pile each lying book takes */
  --lying-height: 40px;
  /* The marks of drag and focus stand on the dark back of the bookcase */
  --color-accent: var(--color-shelf-accent);

  position: relative;
  height: var(--shelf-row);
  /* A little over the sides, so the plank goes from wall to wall */
  margin: 4px -8px 0;
  overflow-x: auto;
  overflow-y: hidden;
  /* The plank stays in view while the books scroll over it: its top, its front and its shadow */
  background: linear-gradient(
    to bottom,
    transparent 0 calc(var(--plank-top) - 10px),
    var(--color-wood-dark) calc(var(--plank-top) - 10px),
    var(--color-wood-light) calc(var(--plank-top) + 6px),
    color-mix(in srgb, var(--color-wood-light) 65%, white) calc(var(--plank-top) + 6px)
      calc(var(--plank-top) + 8px),
    var(--color-wood) calc(var(--plank-top) + 8px),
    var(--color-wood-dark) calc(var(--plank-top) + 32px),
    var(--color-plank-edge) calc(var(--plank-top) + 32px) calc(var(--plank-top) + 36px),
    rgb(0 0 0 / 35%) calc(var(--plank-top) + 36px),
    transparent var(--shelf-row)
  );
}

/* The level grows to hold its tallest pile, however tall */
.tray.piles {
  /* Lying books go one above the other, inside a box too */
  --box-direction: column;
  --box-align: stretch;
  --books-height: max(
    calc(var(--cover-width) * 1.5),
    calc(var(--pile-books) * var(--lying-height))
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
  min-height: var(--shelf-row);
  list-style: none;
}

.group,
.column {
  list-style: none;
}

/* Side by side, the books are all in the line of the level itself */
.tray:not(.piles) .group,
.tray:not(.piles) .books,
.tray:not(.piles) .column {
  display: contents;
}

.tray:not(.piles) .column > .box {
  align-self: flex-end;
  margin-bottom: calc(var(--shelf-row) - var(--plank-top));
}

/* In a pile the boxes stand side by side, with room for the button of each lying book */
.pile .books {
  display: flex;
  align-items: flex-end;
  gap: 30px;
}

.pile .column {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}

.pile .column > .box {
  margin: 0;
}

.books :deep(li[data-copy-id]) {
  flex: none;
}

.books :deep(li.dragged) {
  opacity: 0.4;
}

/* The line that shows where the dragged book goes, between books side by side */
.books :deep(li.drop-before::before),
.books :deep(li.drop-after::after) {
  content: '';
  position: absolute;
  top: var(--shelf-headroom);
  width: 4px;
  height: var(--marker-height, calc(var(--cover-width) * 1.5));
  box-shadow: 0 0 4px rgb(0 0 0 / 70%);
  border-radius: 2px;
  background: var(--color-accent);
}

.books :deep(li.drop-before::before) {
  left: 3px;
}

.books :deep(li.drop-after::after) {
  right: 3px;
}

.spines .books :deep(li.drop-before::before) {
  left: -2px;
}

.spines .books :deep(li.drop-after::after) {
  right: -2px;
}

/* The first and last books keep some distance from the sides of the furniture */
.spines .row {
  box-sizing: border-box;
  padding: 0 10px;
}

/* A pile rests on the plank; the sides are room for the button and to start another pile */
.pile {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  box-sizing: border-box;
  height: var(--plank-top);
  padding: 0 30px;
}

/* Between lying books the line is lying too */
.pile .books :deep(li.drop-before::before),
.pile .books :deep(li.drop-after::after) {
  content: '';
  position: absolute;
  left: 0;
  width: 100%;
  height: 4px;
  border-radius: 2px;
  background: var(--color-accent);
}

.pile .books :deep(li.drop-before::before) {
  top: -2px;
}

.pile .books :deep(li.drop-after::after) {
  top: auto;
  bottom: -2px;
}

/* Where another pile would open */
.pile.new-before::before,
.pile.new-after::after {
  content: '';
  position: absolute;
  bottom: 0;
  width: 4px;
  height: calc(var(--cover-width) * 1.5);
  border-radius: 2px;
  background: var(--color-accent);
}

.pile.new-before::before {
  left: -2px;
}

.pile.new-after::after {
  right: -2px;
}

.empty {
  position: absolute;
  top: calc(var(--shelf-headroom) + 60px);
  left: 50%;
  padding: 4px 16px;
  transform: translateX(-50%);
  border-radius: var(--radius-control);
  background: var(--color-surface);
  box-shadow: var(--shadow);
  color: var(--color-text-muted);
  white-space: nowrap;
  pointer-events: none;
}
</style>
