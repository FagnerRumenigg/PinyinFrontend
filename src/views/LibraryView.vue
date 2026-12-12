<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import BookShelf from '@/components/BookShelf.vue'
import CopyList from '@/components/CopyList.vue'
import EmptyLibrary from '@/components/EmptyLibrary.vue'
import ErrorNotice from '@/components/ErrorNotice.vue'
import LibraryFilters from '@/components/LibraryFilters.vue'
import ListPagination from '@/components/ListPagination.vue'
import NoResults from '@/components/NoResults.vue'
import ShelvesBoard from '@/components/ShelvesBoard.vue'
import ViewToggle from '@/components/ViewToggle.vue'
import { useCopies } from '@/composables/useCopies'
import { SORT_OPTIONS, useLibraryView } from '@/composables/useLibraryView'
import {
  filtersInAddress,
  libraryLocation,
  pageInAddress,
  searchTerm,
  type LibraryFilters as Filters,
} from '@/router/search'
import type { Listing } from '@/types/copy'

const LIST_PAGE_SIZE = 10

const { copies, total, totalPages, hasMore, isLoading, errorMessage, load, loadMore } = useCopies()
const { mode, sort } = useLibraryView()

const route = useRoute()
const router = useRouter()
const term = computed(() => searchTerm(route.query).trim())
const page = computed(() => pageInAddress(route.query))
const isList = computed(() => mode.value === 'list')
// The shelf shows everything; the filters narrow the list only
const filters = computed(() => filtersInAddress(route.query))
const hasFilters = computed(() => isList.value && Object.keys(filters.value).length > 0)
// Without a search, the shelf mode shows the furniture; a search shows the books found
const isFurniture = computed(() => !isList.value && !term.value)

const hasCopies = computed(() => copies.value.length > 0)
// A page without copies is not an empty library: the total tells them apart
const isEmpty = computed(
  () => !hasCopies.value && total.value === 0 && !isLoading.value && !errorMessage.value,
)

// The furniture stays on screen while the total of the library is asked again
const hasBooks = ref(false)
watch([hasCopies, isEmpty], () => {
  if (hasCopies.value) hasBooks.value = true
  if (isEmpty.value) hasBooks.value = false
})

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
  if (isFurniture.value) {
    // The furniture loads what it shows; only the total of the library is needed here
    return load('', { listing: { sort: 'SHELF', size: 1 } })
  }
  if (!isList.value) {
    return load(term.value)
  }
  const { collectionId, situation } = filters.value
  const listing: Listing = {
    sort: sort.value,
    size: LIST_PAGE_SIZE,
    ...(collectionId && { collectionId }),
    ...(situation && { lent: situation === 'lent' }),
  }
  await load(term.value, { page: page.value - 1, listing })
  // An address beyond the last page goes back to the first one
  if (page.value > 1 && !hasCopies.value && !isLoading.value && !errorMessage.value) {
    await router.replace(libraryLocation(term.value, 1, filters.value))
  }
}

/** Retries what failed: the next page of the shelf, or everything that is on screen. */
function retry() {
  return hasCopies.value ? loadMore() : reload()
}

/** Another order starts again from the first page. */
function changeFilters(chosen: Filters) {
  router.replace(libraryLocation(term.value, 1, chosen))
}

function changeOrder() {
  if (page.value > 1) {
    router.replace(libraryLocation(term.value, 1, filters.value))
  }
}

// The route may already be another screen while this one is still mounted
watch([term, page, mode, sort, filters], () => route.name === 'library' && reload())
reload()
</script>

<template>
  <section>
    <div class="heading">
      <div>
        <h1>Minha biblioteca</h1>
        <p class="subtitle">{{ summary }}</p>
      </div>
      <ViewToggle v-model="mode" />
    </div>

    <div v-if="isList && (hasCopies || hasFilters)" class="filters">
      <LibraryFilters :model-value="filters" @update:model-value="changeFilters" />
      <div class="field">
        <label for="order" class="visually-hidden">Ordenar por</label>
        <select id="order" v-model="sort" @change="changeOrder">
          <option v-for="option in SORT_OPTIONS" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
      </div>
    </div>

    <ShelvesBoard v-if="hasBooks && isFurniture" @library-changed="reload" />
    <template v-else-if="hasCopies && isList">
      <div class="card list">
        <CopyList :copies="copies" />
        <ListPagination
          :location-for="(number: number) => libraryLocation(term, number, filters)"
          :page="page"
          :total-pages="totalPages"
          :page-size="LIST_PAGE_SIZE"
          :total="total"
        />
      </div>
    </template>
    <BookShelf v-else-if="hasCopies && !isFurniture" :copies="copies" />
    <div v-else-if="isEmpty && hasFilters" class="card nothing" role="status">
      <p>Nenhum exemplar com esses filtros.</p>
      <RouterLink :to="libraryLocation(term)" class="button">Limpar filtros</RouterLink>
    </div>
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
      <button
        v-else-if="hasMore && !isList && !isFurniture"
        type="button"
        class="button"
        @click="loadMore"
      >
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

.filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-top: 20px;
}

.nothing {
  display: grid;
  justify-items: center;
  gap: 14px;
  text-align: center;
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
