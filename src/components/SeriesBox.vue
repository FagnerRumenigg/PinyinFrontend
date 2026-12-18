<script setup lang="ts">
import { computed } from 'vue'

import { seriesLabel } from '@/composables/copyDetails'
import type { CopySummary } from '@/types/copy'

/**
 * The volumes of a series standing together, in a box like the ones sold in shops. Without the box
 * the books stand on their own, as if this were not here.
 */
const props = defineProps<{ copies: CopySummary[]; isBoxed: boolean }>()

/** What the box shows comes from the first volume in it. */
const first = computed(() => props.copies[0]!)
const label = computed(() =>
  props.isBoxed ? seriesLabel(first.value.series!, first.value.editionName) : undefined,
)
</script>

<template>
  <li :class="isBoxed ? 'box' : 'loose'">
    <ul :aria-label="label">
      <slot />
    </ul>
    <p v-if="isBoxed" class="box-label" :title="label">
      <span class="series-name">{{ first.series }}</span>
      <span v-if="first.editionName" class="edition-name">{{ first.editionName }}</span>
    </p>
  </li>
</template>

<style scoped>
/* The wrappers of a book with no box leave no trace, not even the marker of a list item */
.loose,
.loose > ul {
  display: contents;
  list-style: none;
}

/* A series is not in a box: its books stand together, with a line under them and the name below */
.box {
  flex: none;
  /* A short series still leaves room for its name */
  min-width: 132px;
  width: fit-content;
  margin: 0 8px;
  list-style: none;
}

/* Inside the line the books are only as big as they are, with no room of the shelf around */
.box > ul {
  --shelf-row: auto;
  --shelf-headroom: 0px;
  --spine-room: auto;
  --marker-height: 100%;
  /* Above the book: below it is the name of the series */
  --take-out-top: -28px;

  display: flex;
  /* Side by side, unless the shelf lays its books down */
  flex-direction: var(--box-direction, row);
  justify-content: center;
  align-items: var(--box-align, flex-end);
  padding: 0 4px;
  border-bottom: 2px solid var(--color-text-muted);
  list-style: none;
}

/* As wide as the books, or as the name when it is longer, up to a limit; past it, the name goes on to the next line */
.box-label {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  width: max-content;
  min-width: 100%;
  max-width: 280px;
  /* A name that takes more lines makes the box grow upwards */
  min-height: 36px;
  padding-block: 2px;
  color: var(--color-text-muted);
  font-size: var(--text-small);
  font-weight: 700;
  line-height: 17px;
}

/* In a box wider than the screen, the name follows what is in view */
.box-label span {
  position: sticky;
  right: 12px;
  left: 12px;
  max-width: 100%;
  padding: 0 6px;
  overflow-wrap: anywhere;
}

.edition-name {
  color: var(--color-emphasis);
}
</style>
