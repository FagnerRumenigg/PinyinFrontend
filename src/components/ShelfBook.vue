<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'

import { isAnimated } from '@/composables/animations'
import { takeMoment } from '@/composables/copyMoments'
import { bookTransitionName } from '@/composables/featuredBook'
import type { BookFace } from '@/composables/useBookFace'
import type { CopySummary } from '@/types/copy'

import BookSpine from './BookSpine.vue'
import CopyCover from './CopyCover.vue'

const props = defineProps<{ copy: CopySummary; removable?: boolean; face?: BookFace }>()
defineEmits<{ remove: [] }>()

const isArriving = takeMoment(props.copy.id, 'arrived') && isAnimated('arrival')
const book = useTemplateRef('book')

onMounted(() => {
  if (isArriving) {
    book.value?.scrollIntoView?.({ block: 'nearest' })
  }
})
</script>

<template>
  <li
    ref="book"
    class="book"
    :class="{ arriving: isArriving, standing: face === 'spine', lying: face === 'pile', removable }"
    :title="copy.lent ? `${copy.title} (emprestado)` : copy.title"
  >
    <RouterLink
      :to="{ name: 'copy', params: { id: copy.id } }"
      :aria-label="`Ver detalhes de ${copy.title}${copy.lent ? ', emprestado' : ''}`"
      :draggable="removable ? 'false' : undefined"
    >
      <BookSpine
        v-if="face === 'spine' || face === 'pile'"
        :copy="copy"
        :lying="face === 'pile'"
        :style="{ viewTransitionName: bookTransitionName(copy.id) }"
      />
      <CopyCover
        v-else
        :copy="copy"
        :author="copy.authors.join(', ')"
        :volume="copy.volume"
        :style="{ viewTransitionName: bookTransitionName(copy.id) }"
      />
      <span v-if="copy.lent && (face ?? 'cover') === 'cover'" class="lent">Emprestado</span>
    </RouterLink>
    <button
      v-if="removable"
      type="button"
      class="button danger take-out"
      :aria-label="`Tirar ${copy.title} da estante`"
      @click="$emit('remove')"
    >
      {{ (face ?? 'cover') === 'cover' ? 'Tirar' : '×' }}
    </button>
  </li>
</template>

<style scoped>
/* One shelf row tall, so that every book rests on a plank */
.book {
  position: relative;
  height: var(--shelf-row);
  padding: var(--shelf-headroom) 10px 0;
}

/* Under the book, over the plank, shown while the book is lifted */
.take-out {
  position: absolute;
  top: calc(var(--plank-top) - 3px);
  left: 50%;
  justify-content: center;
  min-height: 0;
  padding: 0 10px;
  transform: translateX(-50%);
  font-size: 0.8rem;
  line-height: 1.6;
  opacity: 0;
}

.book:hover .take-out,
.book:focus-within .take-out {
  opacity: 1;
}

.standing {
  padding-right: 2px;
  padding-left: 2px;
}

/* Spines of different heights rest on the same plank */
.standing a {
  display: flex;
  align-items: flex-end;
  height: calc(var(--cover-width) * 1.5);
}

/* The link is as tall as the tallest spine: the focus goes around the book itself */
.standing a:focus-visible {
  outline: none;
}

.standing a:focus-visible :deep(.spine) {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.standing .take-out {
  padding: 0 9px;
  font-size: 1rem;
}

/* In a pile the book is only as tall as its spine is thick */
.book.lying {
  width: fit-content;
  margin: 0 auto;
  height: var(--lying-height);
  padding: 0;
}

.lying a {
  display: flex;
  justify-content: center;
}

/* Under the book there is another: the button goes beside it */
.lying .take-out {
  top: 50%;
  right: -26px;
  left: auto;
  padding: 0 8px;
  transform: translateY(-50%);
}

a {
  position: relative;
  display: block;
  border-radius: 6px;
  text-decoration: none;
}

/* The book is pulled out a little from the shelf */
a:hover,
a:focus-visible,
/* The book stays lifted while the pointer goes down to its button */
.removable:hover a {
  filter: drop-shadow(0 10px 8px rgb(0 0 0 / 30%));
  transform: translateY(-10px) rotate(-1.5deg);
}

/* A lying book slides out of the pile instead of lifting into the one above */
.lying a:hover,
.lying a:focus-visible,
.removable.lying:hover a {
  transform: translateX(-10px);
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
