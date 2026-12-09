<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { copyCountLabel } from '@/composables/collectionLabels'
import type { Collection } from '@/types/collection'

import ActionMenu from './ActionMenu.vue'
import AppIcon from './AppIcon.vue'
import BookCover from './BookCover.vue'

defineProps<{ collection: Collection }>()
defineEmits<{ edit: []; delete: [] }>()
</script>

<template>
  <li class="collection">
    <ActionMenu class="menu" :label="`Ações da coleção ${collection.name}`">
      <button type="button" @click="$emit('edit')">Editar coleção</button>
      <button type="button" @click="$emit('delete')">Excluir coleção</button>
    </ActionMenu>

    <div class="preview">
      <template v-if="collection.preview.length">
        <BookCover
          v-for="copy in collection.preview"
          :key="copy.id"
          :title="copy.title"
          :color="copy.fallbackCoverColor"
          aria-hidden="true"
        />
      </template>
      <p v-else class="empty">
        <AppIcon name="book" class="emblem" />
        Ainda sem exemplares
      </p>
    </div>

    <h2>{{ collection.name }}</h2>
    <p>{{ copyCountLabel(collection.copyCount) }}</p>
    <p v-if="collection.description" class="description">{{ collection.description }}</p>
    <RouterLink
      :to="{ name: 'collection', params: { id: collection.id } }"
      class="button primary open"
      :aria-label="`Abrir a coleção ${collection.name}`"
    >
      Abrir coleção →
    </RouterLink>
  </li>
</template>

<style scoped>
.collection {
  --cover-width: 90px;

  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 18px 40px;
  border: 1px solid var(--color-accent);
  border-radius: 14px;
  background: var(--color-surface);
  overflow-wrap: anywhere;
}

.menu {
  position: absolute;
  top: 14px;
  right: 14px;
}

.preview {
  display: flex;
  justify-content: center;
  align-items: flex-end;
  gap: 18px;
  height: 154px;
  margin-bottom: 12px;
  border-bottom: 10px solid var(--color-wood);
  border-radius: 3px;
}

.empty {
  display: grid;
  justify-items: center;
  gap: 8px;
  align-self: center;
}

.emblem {
  width: 54px;
  height: 54px;
  color: var(--color-accent);
  stroke-width: 1.2;
}

h2 {
  font-size: 1.6rem;
  line-height: 1.2;
}

.description {
  font-style: italic;
}

.open {
  justify-content: center;
  margin-top: auto;
}
</style>
