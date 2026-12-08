<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import BookShelf from '@/components/BookShelf.vue'
import CopyList from '@/components/CopyList.vue'
import EmptyLibrary from '@/components/EmptyLibrary.vue'
import ErrorNotice from '@/components/ErrorNotice.vue'
import ListPagination from '@/components/ListPagination.vue'
import NoResults from '@/components/NoResults.vue'
import { useCopies } from '@/composables/useCopies'
import { SORT_OPTIONS, useLibraryView } from '@/composables/useLibraryView'
import { libraryLocation, pageInAddress, searchTerm } from '@/router/search'

const LIST_PAGE_SIZE = 10

const { copies, total, totalPages, hasMore, isLoading, errorMessage, load, loadMore } = useCopies()
const { mode, sort } = useLibraryView()

const route = useRoute()
const router = useRouter()
const term = computed(() => searchTerm(route.query).trim())
const page = computed(() => pageInAddress(route.query))
const isList = computed(() => mode.value === 'list')

const hasCopies = computed(() => copies.value.length > 0)
// A page without copies is not an empty library: the total tells them apart
const isEmpty = computed(
  () => !hasCopies.value && total.value === 0 && !isLoading.value && !errorMessage.value,
)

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

/** The shelf grows page by page; the list shows one page at a time. */
async function reload() {
  if (!isList.value) {
    return load(term.value)
  }
  const listing = { sort: sort.value, size: LIST_PAGE_SIZE }
  await load(term.value, { page: page.value - 1, listing })
  // An address beyond the last page goes back to the first one
  if (page.value > 1 && !hasCopies.value && !isLoading.value && !errorMessage.value) {
    await router.replace(libraryLocation(term.value))
  }
}

/** Retries what failed: the next page of the shelf, or everything that is on screen. */
function retry() {
  return hasCopies.value ? loadMore() : reload()
}

/** Another order starts again from the first page. */
function changeOrder() {
  if (page.value > 1) {
    router.replace(libraryLocation(term.value))
  }
}

// The route may already be another screen while this one is still mounted
watch([term, page, mode, sort], () => route.name === 'library' && reload())
reload()
</script>

<template>
  <section>
    <div class="heading">
      <div>
        <h1>Minha biblioteca</h1>
        <p class="subtitle">{{ summary }}</p>
      </div>
      <div class="views" role="group" aria-label="Modo de exibição">
        <button
          type="button"
          class="button"
          :class="{ primary: !isList }"
          :aria-pressed="!isList"
          @click="mode = 'shelf'"
        >
          <AppIcon name="shelf" />
          Estante
        </button>
        <button
          type="button"
          class="button"
          :class="{ primary: isList }"
          :aria-pressed="isList"
          @click="mode = 'list'"
        >
          <AppIcon name="list" />
          Lista
        </button>
      </div>
    </div>

    <div v-if="isList && hasCopies" class="field order">
      <label for="order">Ordenar por</label>
      <select id="order" v-model="sort" @change="changeOrder">
        <option v-for="option in SORT_OPTIONS" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
    </div>

    <template v-if="hasCopies && isList">
      <div class="card list">
        <CopyList :copies="copies" />
        <ListPagination
          :location-for="(number: number) => libraryLocation(term, number)"
          :page="page"
          :total-pages="totalPages"
          :page-size="LIST_PAGE_SIZE"
          :total="total"
        />
      </div>
    </template>
    <BookShelf v-else-if="hasCopies" :copies="copies" />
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
      <button v-else-if="hasMore && !isList" type="button" class="button" @click="loadMore">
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

.order {
  max-width: 320px;
  margin-top: 20px;
}

.list {
  margin-top: 16px;
  padding: 16px 20px;
}

.status {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  margin-top: 20px;
}
</style>
