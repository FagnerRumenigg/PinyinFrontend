<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { useHeaderSearch } from '@/composables/useHeaderSearch'

import AppIcon from './AppIcon.vue'
import ButtonContent from './ButtonContent.vue'

const { text, searchNow, searchAfterPause } = useHeaderSearch()
</script>

<template>
  <header>
    <form class="search" role="search" @submit.prevent="searchNow">
      <AppIcon name="search" />
      <input
        type="search"
        aria-label="Pesquisar no meu acervo"
        placeholder="Pesquisar no meu acervo por título ou ISBN"
        v-model="text"
        @input="searchAfterPause"
      />
    </form>
    <RouterLink to="/adicionar" class="button primary">
      <ButtonContent icon="plus" label="Adicionar" />
    </RouterLink>
  </header>
</template>

<style scoped>
header {
  display: flex;
  gap: 16px;
}

.search {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 12px;
  padding: 11px 20px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-control);
  background: var(--color-surface);
  box-shadow: var(--shadow);
}

/* The ring goes around the whole field, not only where the text is */
.search:focus-within {
  outline: 3px solid var(--color-accent);
  outline-offset: 2px;
}

input:focus-visible {
  outline: none;
}

input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: none;
}
</style>
