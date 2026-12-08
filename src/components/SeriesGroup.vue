<script setup lang="ts">
import type { CopySummary } from '@/types/copy'

import ShelfBook from './ShelfBook.vue'

defineProps<{ series: string; copies: CopySummary[] }>()
</script>

<template>
  <li class="series">
    <p class="label">{{ series }} · {{ copies.length }} volumes</p>
    <ul>
      <ShelfBook v-for="copy in copies" :key="copy.id" :copy="copy" />
    </ul>
  </li>
</template>

<style scoped>
.series {
  position: relative;
  max-width: 100%;
  padding: 0 14px;
}

/* Bookends */
.series::before,
.series::after {
  content: '';
  position: absolute;
  top: var(--shelf-headroom);
  width: 8px;
  height: calc(var(--cover-width) * 1.5);
  border-radius: 3px;
  background: var(--color-wood);
}

.series::before {
  left: 3px;
}

.series::after {
  right: 3px;
}

.label {
  position: absolute;
  top: 2px;
  left: 50%;
  max-width: 100%;
  padding: 2px 14px;
  overflow: hidden;
  transform: translateX(-50%);
  border: 1px solid var(--color-accent);
  border-radius: 8px;
  background: var(--color-surface);
  white-space: nowrap;
  text-overflow: ellipsis;
}

ul {
  display: flex;
  flex-wrap: wrap;
  list-style: none;
}
</style>
