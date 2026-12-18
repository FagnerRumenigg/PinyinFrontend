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
      <input
        type="search"
        aria-label="Pesquisar no meu acervo"
        placeholder="Pesquisar no meu acervo por título ou ISBN"
        v-model="text"
        @input="searchAfterPause"
      />
      <button type="submit" class="button primary" aria-label="Pesquisar">
        <AppIcon name="search" />
      </button>
    </form>
    <RouterLink to="/adicionar" class="button primary">
      <ButtonContent icon="plus" label="Adicionar" />
    </RouterLink>
  </header>
</template>

<style scoped>
header {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.search {
  display: flex;
  flex: 0 1 520px;
  align-items: stretch;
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
  padding: 11px 20px;
  border: 0;
  background: none;
}

/* The button is part of the field, like in the bookstores */
.search .button {
  min-height: 0;
  padding: 0 18px;
  border-radius: 0 var(--radius-control) var(--radius-control) 0;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 28%);
  translate: none;
}
</style>
