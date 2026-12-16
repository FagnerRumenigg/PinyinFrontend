<script setup lang="ts">
import { useDesktopWindow } from '@/composables/useDesktopWindow'

import AppIcon from './AppIcon.vue'

// Takes the whole window: without the local service nothing else works
defineEmits<{ retry: [] }>()

// A browser tab cannot be closed by the page
const { close } = useDesktopWindow()
</script>

<template>
  <div class="startup" role="alert">
    <AppIcon name="warning" class="emblem" />
    <h1>Não foi possível abrir sua biblioteca</h1>
    <p class="subtitle">
      O serviço local do aplicativo não respondeu. Tente novamente. Se continuar, feche e abra o
      aplicativo.
    </p>
    <div class="actions">
      <button v-if="close" type="button" class="button" @click="close">Fechar</button>
      <button type="button" class="button primary" @click="$emit('retry')">Tentar novamente</button>
    </div>
  </div>
</template>

<style scoped>
.actions {
  display: flex;
  gap: 14px;
}

.startup {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  min-height: 100vh;
  padding: 40px;
  text-align: center;
}

.emblem {
  width: 72px;
  height: 72px;
  color: var(--color-accent);
  stroke-width: 1.2;
}

h1 {
  font-size: var(--text-display);
}

p {
  max-width: 36em;
}
</style>
