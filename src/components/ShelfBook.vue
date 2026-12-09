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
      :aria-label="`Ver detalhes de ${copy.title}${copy.lent ? ', emprestado' : ''}`"
    >
      <BookCover
        :title="copy.title"
        :author="copy.authors.join(', ')"
        :volume="copy.volume"
        :color="copy.fallbackCoverColor"
      />
      <span v-if="copy.lent" class="lent">Emprestado</span>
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
  position: relative;
  display: block;
  border-radius: 6px;
  text-decoration: none;
  transition: transform 0.15s;
}

a:hover,
a:focus-visible {
  transform: translateY(-6px);
}
.lent {
  position: absolute;
  right: 6px;
  bottom: 10px;
  padding: 1px 10px;
  border: 1px solid var(--color-accent);
  border-radius: 999px;
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 0.85rem;
}
</style>
