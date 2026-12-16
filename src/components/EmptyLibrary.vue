<script setup lang="ts">
import { RouterLink } from 'vue-router'

import AppIcon from './AppIcon.vue'
import ButtonContent from './ButtonContent.vue'
</script>

<template>
  <div class="empty">
    <AppIcon name="book" class="emblem" />
    <h2>Sua biblioteca começa com um livro</h2>
    <p class="subtitle">Cadastre só o título e complete os detalhes quando quiser.</p>
    <RouterLink to="/adicionar" class="button primary">
      <ButtonContent icon="plus" label="Adicionar seus primeiros livros" />
    </RouterLink>
    <p class="welcome">Livros, HQs e mangás são bem-vindos.</p>

    <div class="plank" aria-hidden="true" />
    <div class="plank" aria-hidden="true" />
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  margin-top: 24px;
  text-align: center;
}

.emblem {
  width: 90px;
  height: 90px;
  color: var(--color-accent);
  stroke-width: 1;
}

h2 {
  font-size: var(--text-display);
  line-height: 1.2;
}

.welcome {
  color: var(--color-text-muted);
  font-style: italic;
}

.plank {
  width: 100%;
  height: 18px;
  margin-top: 60px;
  border-top: 4px solid var(--color-wood-light);
  border-radius: 3px;
  background: var(--color-wood);
  box-shadow: 0 8px 12px rgb(0 0 0 / 22%);
}
</style>
