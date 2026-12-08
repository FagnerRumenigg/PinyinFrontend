<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import { libraryLocation } from '@/router/search'

import AppIcon from './AppIcon.vue'

const props = defineProps<{ term: string }>()

const ISBN = /^(\d{9}[\dX]|\d{13})$/i

// What was searched fills the matching field of the registration
const registration = computed(() => {
  const term = props.term.trim()
  const field = ISBN.test(term.replace(/[\s-]/g, '')) ? 'isbn' : 'titulo'
  return { name: 'add-copy', query: { [field]: term } }
})
</script>

<template>
  <div class="card no-results">
    <AppIcon name="search" class="emblem" />
    <h2>Nenhum exemplar encontrado</h2>
    <p>
      Confira a escrita ou pesquise pelo ISBN. Se o livro ainda não está no acervo, adicione agora.
    </p>
    <div class="actions">
      <RouterLink :to="libraryLocation()" class="button">Limpar busca</RouterLink>
      <RouterLink :to="registration" class="button primary">
        Adicionar “{{ term.trim() }}”
      </RouterLink>
    </div>
  </div>
</template>

<style scoped>
.no-results {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  text-align: center;
  overflow-wrap: anywhere;
}

.emblem {
  width: 64px;
  height: 64px;
  color: var(--color-accent);
  stroke-width: 1.2;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 14px;
  margin-top: 8px;
}
</style>
