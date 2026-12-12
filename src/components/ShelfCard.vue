<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { shelfSummary } from '@/composables/shelfLabels'
import type { Shelf } from '@/types/shelf'

import ActionMenu from './ActionMenu.vue'
import AppIcon from './AppIcon.vue'

defineProps<{ shelf: Shelf }>()
defineEmits<{ rename: []; delete: [] }>()
</script>

<template>
  <li class="shelf-card">
    <ActionMenu class="menu" :label="`Ações da estante ${shelf.name}`">
      <button type="button" @click="$emit('rename')">Renomear estante</button>
      <button type="button" @click="$emit('delete')">Excluir estante</button>
    </ActionMenu>

    <AppIcon name="shelf" class="emblem" />
    <h2>{{ shelf.name }}</h2>
    <p>{{ shelfSummary(shelf.rowCount, shelf.copyCount) }}</p>
    <RouterLink
      :to="{ name: 'shelf', params: { id: shelf.id } }"
      class="button primary open"
      :aria-label="`Abrir a estante ${shelf.name}`"
    >
      Abrir estante →
    </RouterLink>
  </li>
</template>

<style scoped>
.shelf-card {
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

.emblem {
  width: 54px;
  height: 54px;
  margin-bottom: 8px;
  color: var(--color-accent);
  stroke-width: 1.2;
}

h2 {
  font-size: 1.6rem;
  line-height: 1.2;
}

.open {
  justify-content: center;
  margin-top: 12px;
}
</style>
