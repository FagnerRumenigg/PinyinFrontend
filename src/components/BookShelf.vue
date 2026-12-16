<script setup lang="ts">
import { computed, nextTick } from 'vue'

import { placeInGrid } from '@/composables/dropPlace'
import { groupBySeries } from '@/composables/groupBySeries'
import { useDragSort } from '@/composables/useDragSort'
import type { CopySummary } from '@/types/copy'

import SeriesGroup from './SeriesGroup.vue'
import ShelfBook from './ShelfBook.vue'

const props = defineProps<{
  copies: CopySummary[]
  /** In the order of the person: the books stand one by one and can be moved */
  sortable?: boolean
}>()
const emit = defineEmits<{
  /** The index may be one before or one after the shown ones, in another page */
  move: [copyId: number, index: number]
  askPosition: [copyId: number]
}>()

const entries = computed(() => groupBySeries(props.copies))
const { draggedId, start, over, drop, end } = useDragSort(placeInGrid, (id, index) =>
  emit('move', id, index),
)

async function step(event: KeyboardEvent, id: number, direction: number) {
  const focused = event.target as HTMLElement
  emit('move', id, props.copies.findIndex((copy) => copy.id === id) + direction)
  // Moving an element in the page takes the focus from it
  await nextTick()
  focused.focus()
}
</script>

<template>
  <ul v-if="sortable" class="shelf" @dragover="over" @drop="drop">
    <ShelfBook
      v-for="copy in copies"
      :key="copy.id"
      :copy="copy"
      sortable
      draggable="true"
      :data-copy-id="copy.id"
      :class="{ dragged: copy.id === draggedId }"
      @dragstart="start($event, copy.id)"
      @dragend="end"
      @contextmenu.prevent="emit('askPosition', copy.id)"
      @keydown.alt.left.prevent="step($event, copy.id, -1)"
      @keydown.alt.right.prevent="step($event, copy.id, 1)"
    />
  </ul>
  <ul v-else class="shelf">
    <template v-for="entry in entries" :key="entry.copies[0]!.id">
      <SeriesGroup
        v-if="entry.series && entry.copies.length > 1"
        :series="entry.series"
        :copies="entry.copies"
      />
      <ShelfBook v-else :copy="entry.copies[0]!" />
    </template>
  </ul>
</template>

<style scoped>
.dragged {
  opacity: 0.4;
}

.shelf {
  --cover-width: 150px;
  --shelf-headroom: 40px;
  /* Where the books rest: headroom plus the height of the cover */
  --plank-top: calc(var(--shelf-headroom) + var(--cover-width) * 1.5);
  --shelf-row: calc(var(--plank-top) + 52px);

  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  margin-top: 16px;
  list-style: none;
  /* Planks drawn across the whole width, one per row */
  background: repeating-linear-gradient(
    to bottom,
    transparent 0 var(--plank-top),
    var(--color-wood-light) var(--plank-top) calc(var(--plank-top) + 4px),
    var(--color-wood) calc(var(--plank-top) + 4px) calc(var(--plank-top) + 15px),
    var(--color-plank-edge) calc(var(--plank-top) + 15px) calc(var(--plank-top) + 18px),
    rgb(0 0 0 / 18%) calc(var(--plank-top) + 18px) calc(var(--plank-top) + 24px),
    transparent calc(var(--plank-top) + 24px) var(--shelf-row)
  );
}
</style>
