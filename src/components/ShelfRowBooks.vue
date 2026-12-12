<script setup lang="ts">
import type { CopySummary } from '@/types/copy'

import ShelfBook from './ShelfBook.vue'

/** The books of one shelf level, in the order the user put them, with no limit: the plank scrolls. */
defineProps<{ copies: CopySummary[]; label: string }>()
defineEmits<{ takeOut: [copy: CopySummary] }>()
</script>

<template>
  <div class="tray" data-no-drag role="region" :aria-label="label" tabindex="0">
    <ul class="row">
      <ShelfBook
        v-for="copy in copies"
        :key="copy.id"
        :copy="copy"
        removable
        @remove="$emit('takeOut', copy)"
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

.empty {
  position: absolute;
  top: calc(var(--shelf-headroom) + 20px);
  left: 0;
  right: 0;
  font-style: italic;
  text-align: center;
}
</style>
