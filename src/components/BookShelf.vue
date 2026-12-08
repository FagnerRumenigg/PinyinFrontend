<script setup lang="ts">
import { computed } from 'vue'

import { groupBySeries } from '@/composables/groupBySeries'
import type { CopySummary } from '@/types/copy'

import SeriesGroup from './SeriesGroup.vue'
import ShelfBook from './ShelfBook.vue'

const props = defineProps<{ copies: CopySummary[] }>()

const entries = computed(() => groupBySeries(props.copies))
</script>

<template>
  <ul class="shelf">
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
    var(--color-wood) calc(var(--plank-top) + 4px) calc(var(--plank-top) + 18px),
    rgb(0 0 0 / 18%) calc(var(--plank-top) + 18px) calc(var(--plank-top) + 24px),
    transparent calc(var(--plank-top) + 24px) var(--shelf-row)
  );
}
</style>
