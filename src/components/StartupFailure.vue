<script setup lang="ts">
import AppIcon from './AppIcon.vue'

// Takes the whole window: without the local service nothing else works
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="startup" role="alert">
    <AppIcon name="warning" class="emblem" />
    <h1>Não foi possível abrir sua biblioteca</h1>
    <p class="subtitle">
      O serviço local do aplicativo não respondeu. Tente novamente. Se continuar, feche e abra o
      aplicativo.
    </p>
    <button type="button" class="button primary" @click="$emit('retry')">Tentar novamente</button>
  </div>
</template>

<style scoped>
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
  font-size: 2rem;
}

p {
  max-width: 36em;
}
</style>
