<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import BookShelf from '@/components/BookShelf.vue'
import EmptyLibrary from '@/components/EmptyLibrary.vue'
import ErrorNotice from '@/components/ErrorNotice.vue'
import NoResults from '@/components/NoResults.vue'
import { useCopies } from '@/composables/useCopies'
import { searchTerm } from '@/router/search'

const { copies, total, hasMore, isLoading, errorMessage, load, loadMore } = useCopies()

const route = useRoute()
const term = computed(() => searchTerm(route.query).trim())

const hasCopies = computed(() => copies.value.length > 0)
const isEmpty = computed(() => !hasCopies.value && !isLoading.value && !errorMessage.value)

const summary = computed(() => {
  if (!hasCopies.value && !isEmpty.value) {
    return ''
  }
  const count = hasCopies.value ? total.value : 0
  if (term.value) {
    return `${count === 1 ? '1 resultado' : `${count} resultados`} para “${term.value}”`
  }
  if (count === 0) {
    return 'Nenhum exemplar no acervo.'
  }
  return count === 1 ? '1 exemplar no acervo' : `${count} exemplares no acervo`
})

/** Retries what failed: the next page, or the first one when nothing was loaded. */
function retry() {
  return hasCopies.value ? loadMore() : load(term.value)
}

// The route may already be another screen while this one is still mounted
watch(term, () => route.name === 'library' && load(term.value))
load(term.value)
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
    <NoResults v-else-if="isEmpty && term" :term="term" />
    <EmptyLibrary v-else-if="isEmpty" />

    <div class="status">
      <p v-if="isLoading" role="status">Carregando…</p>
      <template v-else-if="errorMessage">
        <ErrorNotice>
          <p>{{ errorMessage }}</p>
        </ErrorNotice>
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
