<script setup lang="ts">
import { RouterLink } from 'vue-router'

import type { CopySummary } from '@/types/copy'

import BookCover from './BookCover.vue'

defineProps<{ copy: CopySummary }>()
</script>

<template>
  <li class="book" :title="copy.title">
    <RouterLink
      :to="{ name: 'copy', params: { id: copy.id } }"
      :aria-label="`Ver detalhes de ${copy.title}`"
    >
      <BookCover
        :title="copy.title"
        :author="copy.authors.join(', ')"
        :volume="copy.volume"
        :color="copy.fallbackCoverColor"
      />
    </RouterLink>
  </li>
</template>

<style scoped>
/* One shelf row tall, so that every book rests on a plank */
.book {
  height: var(--shelf-row);
  padding: var(--shelf-headroom) 10px 0;
}

a {
  display: block;
  border-radius: 6px;
  text-decoration: none;
  transition: transform 0.15s;
}

a:hover,
a:focus-visible {
  transform: translateY(-6px);
}
</style>
