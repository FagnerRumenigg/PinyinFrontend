<script setup lang="ts">
import { dataUrl, PREVIEW_COLOR } from '@/composables/coverImage'
import type { CatalogEdition } from '@/types/catalog'

import BookCover from './BookCover.vue'

defineProps<{ editions: CatalogEdition[] }>()
const emit = defineEmits<{ select: [edition: CatalogEdition] }>()
</script>

<template>
  <ul class="results">
    <li v-for="edition in editions" :key="edition.isbn">
      <BookCover
        :image="edition.cover && dataUrl(edition.cover)"
        :title="edition.title"
        :color="PREVIEW_COLOR"
        aria-hidden="true"
      />
      <div class="about">
        <p class="title">{{ edition.title }}</p>
        <p v-if="edition.authors.length">{{ edition.authors.join(' · ') }}</p>
        <p class="hint">
          {{ [edition.publisher, `ISBN ${edition.isbn}`].filter(Boolean).join(' · ') }}
        </p>
      </div>
      <button
        type="button"
        class="button"
        :aria-label="`Selecionar a edição ${edition.title}, ISBN ${edition.isbn}`"
        @click="emit('select', edition)"
      >
        Selecionar edição
      </button>
    </li>
  </ul>
</template>

<style scoped>
.results {
  margin-top: 12px;
  list-style: none;
}

.results li {
  --cover-width: 80px;

  display: flex;
  align-items: center;
  gap: 24px;
  padding: 14px 0;
  border-top: 1px solid var(--color-accent);
}

.about {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.title {
  font-size: var(--text-large);
  font-weight: 700;
}
</style>
