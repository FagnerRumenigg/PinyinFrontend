<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'

import { takeMoment } from '@/composables/copyMoments'
import { bookTransitionName } from '@/composables/featuredBook'
import type { CopySummary } from '@/types/copy'

import CopyCover from './CopyCover.vue'

const props = defineProps<{ copy: CopySummary }>()

const isArriving = takeMoment(props.copy.id, 'arrived')
const book = useTemplateRef('book')

onMounted(() => {
  if (isArriving) {
    book.value?.scrollIntoView?.({ block: 'nearest' })
  }
})
</script>

<template>
  <li ref="book" class="book" :class="{ arriving: isArriving }" :title="copy.title">
    <RouterLink
      :to="{ name: 'copy', params: { id: copy.id } }"
      :aria-label="`Ver detalhes de ${copy.title}${copy.lent ? ', emprestado' : ''}`"
    >
      <CopyCover
        :copy="copy"
        :author="copy.authors.join(', ')"
        :volume="copy.volume"
        :style="{ viewTransitionName: bookTransitionName(copy.id) }"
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
}

/* The book is pulled out a little from the shelf */
a:hover,
a:focus-visible {
  filter: drop-shadow(0 10px 8px rgb(0 0 0 / 30%));
  transform: translateY(-10px) rotate(-1.5deg);
}

@media (prefers-reduced-motion: no-preference) {
  a {
    transition:
      transform 0.18s ease-out,
      filter 0.18s ease-out;
  }

  /* A new book comes down and settles on its plank */
  .arriving a {
    animation: arrive 0.3s 0.2s ease-out backwards;
  }
}

@keyframes arrive {
  from {
    opacity: 0;
    transform: translateY(-36px);
  }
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
