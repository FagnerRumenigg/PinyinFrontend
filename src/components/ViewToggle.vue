<script setup lang="ts">
import type { LibraryMode } from '@/composables/useLibraryView'

import AppIcon from './AppIcon.vue'

const mode = defineModel<LibraryMode>({ required: true })

const OPTIONS = [
  { value: 'shelf', label: 'Estante', icon: 'shelf' },
  { value: 'list', label: 'Lista', icon: 'list' },
] as const
</script>

<template>
  <div class="views" role="group" aria-label="Modo de exibição">
    <button
      v-for="option in OPTIONS"
      :key="option.value"
      type="button"
      class="button"
      :class="{ primary: mode === option.value }"
      :aria-pressed="mode === option.value"
      @click="mode = option.value"
    >
      <AppIcon :name="option.icon" />
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.views {
  display: flex;
  gap: 8px;
}
</style>
