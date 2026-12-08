<script setup lang="ts">
import { computed, onMounted } from 'vue'

import AppIcon from '@/components/AppIcon.vue'
import BookShelf from '@/components/BookShelf.vue'
import EmptyLibrary from '@/components/EmptyLibrary.vue'
import { useCopies } from '@/composables/useCopies'

const { copies, total, hasMore, isLoading, errorMessage, load, loadMore } = useCopies()

const hasCopies = computed(() => copies.value.length > 0)
const isEmpty = computed(() => !hasCopies.value && !isLoading.value && !errorMessage.value)

const summary = computed(() => {
  if (isEmpty.value) {
    return 'Nenhum exemplar no acervo.'
  }
  if (!hasCopies.value) {
    return ''
  }
  return total.value === 1 ? '1 exemplar no acervo' : `${total.value} exemplares no acervo`
})

/** Retries what failed: the next page, or the first one when nothing was loaded. */
function retry() {
  return hasCopies.value ? loadMore() : load()
}

onMounted(load)
</script>

<template>
  <section>
    <div class="heading">
      <div>
        <h1>Minha biblioteca</h1>
        <p class="subtitle">{{ summary }}</p>
      </div>
      <div class="views" role="group" aria-label="Modo de exibição">
        <button type="button" class="button primary" aria-pressed="true">
          <AppIcon name="shelf" />
          Estante
        </button>
        <button type="button" class="button" title="Em breve" disabled>
          <AppIcon name="list" />
          Lista
        </button>
      </div>
    </div>

    <BookShelf v-if="hasCopies" :copies="copies" />
    <EmptyLibrary v-else-if="isEmpty" />

    <div class="status">
      <p v-if="isLoading" role="status">Carregando…</p>
      <template v-else-if="errorMessage">
        <p class="error" role="alert">{{ errorMessage }}</p>
        <button type="button" class="button" @click="retry">Tentar novamente</button>
      </template>
      <button v-else-if="hasMore" type="button" class="button" @click="loadMore">
        Carregar mais
      </button>
    </div>
  </section>
</template>

<style scoped>
.heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.views {
  display: flex;
  gap: 8px;
}

.status {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  margin-top: 20px;
}
</style>
