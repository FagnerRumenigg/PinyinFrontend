<script setup lang="ts">
import { RouterLink } from 'vue-router'

import BlankState from './BlankState.vue'
import ButtonContent from './ButtonContent.vue'
</script>

<template>
  <BlankState>
    <h2>Sua biblioteca começa com um livro</h2>
    <p class="subtitle">Cadastre só o título e complete os detalhes quando quiser.</p>
    <RouterLink to="/adicionar" class="button primary">
      <ButtonContent icon="plus" label="Adicionar seus primeiros livros" />
    </RouterLink>
    <p class="welcome">Livros, HQs e mangás são bem-vindos.</p>
  </BlankState>
</template>

<style scoped>
h2 {
  font-size: var(--text-display);
  line-height: 1.2;
}

.welcome {
  color: var(--color-text-muted);
  font-style: italic;
}
</style>
