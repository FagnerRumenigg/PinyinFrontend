<script setup lang="ts">
import type { CopySummary } from '@/types/copy'

import BookCover from './BookCover.vue'

defineProps<{ copy: CopySummary }>()
</script>

<template>
  <li class="book" :title="copy.title">
    <BookCover
      :title="copy.title"
      :author="copy.authors.join(', ')"
      :volume="copy.volume"
      :color="copy.fallbackCoverColor"
    />
  </li>
</template>

<style scoped>
/* One shelf row tall, so that every book rests on a plank */
.book {
  height: var(--shelf-row);
  padding: var(--shelf-headroom) 10px 0;
}
</style>
