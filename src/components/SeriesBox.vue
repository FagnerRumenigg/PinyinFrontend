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
  <li
    :class="isBoxed ? 'box' : 'loose'"
    :style="isBoxed ? { '--box-color': first.fallbackCoverColor } : undefined"
  >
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

.box {
  flex: none;
  /* A short series still leaves room for its name */
  min-width: 132px;
  width: fit-content;
  margin: 0 6px;
  padding: 8px 8px 0;
  border-radius: 6px;
  background:
    linear-gradient(
      90deg,
      rgb(255 255 255 / 12%),
      transparent 14px calc(100% - 14px),
      rgb(0 0 0 / 28%)
    ),
    color-mix(in srgb, var(--box-color) 68%, black);
  box-shadow:
    8px 0 12px rgb(0 0 0 / 40%),
    inset 0 0 0 1px rgb(255 255 255 / 16%);
  list-style: none;
}

/* Inside the box the books are only as big as they are, with no room of the shelf around */
.box > ul {
  --shelf-row: auto;
  --shelf-headroom: 0px;
  --spine-room: auto;
  --marker-height: 100%;
  /* Above the book: below it is the name of the box */
  --take-out-top: -28px;

  display: flex;
  /* Side by side, unless the shelf lays its books down */
  flex-direction: var(--box-direction, row);
  justify-content: center;
  align-items: var(--box-align, flex-end);
  padding: 6px 4px 0;
  background: rgb(0 0 0 / 40%);
  box-shadow: inset 0 8px 10px rgb(0 0 0 / 50%);
  list-style: none;
}

/* As wide as the books, never wider because of a long name */
.box-label {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 0;
  min-width: 100%;
  height: 36px;
  margin: 4px 0;
  border-radius: 3px;
  background: #fdf6e3;
  color: #3a2700;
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
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.edition-name {
  color: #8a2b1c;
}
</style>
