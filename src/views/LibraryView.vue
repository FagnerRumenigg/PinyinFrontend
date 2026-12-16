<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import BookShelf from '@/components/BookShelf.vue'
import ButtonContent from '@/components/ButtonContent.vue'
import CopyList from '@/components/CopyList.vue'
import EmptyLibrary from '@/components/EmptyLibrary.vue'
import ErrorNotice from '@/components/ErrorNotice.vue'
import FaceToggle from '@/components/FaceToggle.vue'
import LibraryFilters from '@/components/LibraryFilters.vue'
import ListPagination from '@/components/ListPagination.vue'
import NoResults from '@/components/NoResults.vue'
import ShelvesBoard from '@/components/ShelvesBoard.vue'
import ViewToggle from '@/components/ViewToggle.vue'
import { useBookFace } from '@/composables/useBookFace'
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
const SHELF_PAGE_SIZE = 24

const { copies, total, totalPages, isLoading, errorMessage, load } = useCopies()
const { mode, sort } = useLibraryView()
const face = useBookFace()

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

async function reload() {
  if (isFurniture.value) {
    // The furniture loads what it shows; only the total of the library is needed here
    return load('', { listing: { sort: 'SHELF', size: 1 } })
  }
  const { collectionId, situation } = filters.value
  const listing: Listing = isList.value
    ? {
        sort: sort.value,
        size: LIST_PAGE_SIZE,
        ...(collectionId && { collectionId }),
        ...(situation && { lent: situation === 'lent' }),
      }
    : { sort: 'SHELF', size: SHELF_PAGE_SIZE }
  await load(term.value, { page: page.value - 1, listing })
  // An address beyond the last page goes back to the first one
  if (page.value > 1 && !hasCopies.value && !isLoading.value && !errorMessage.value) {
    await router.replace(libraryLocation(term.value, 1, filters.value))
  }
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
    <h1>Minha biblioteca</h1>
    <p class="subtitle">{{ summary }}</p>
    <div class="viewing">
      <ViewToggle v-model="mode" />
      <FaceToggle v-if="hasBooks && isFurniture" v-model="face" />
      <RouterLink v-if="hasBooks" :to="{ name: 'delete-copies' }" class="button delete-many">
        <ButtonContent icon="trash" label="Excluir vários" />
      </RouterLink>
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

    <ShelvesBoard v-if="hasBooks && isFurniture" :face="face" @library-changed="reload" />
    <template v-else-if="hasCopies && isList">
      <div class="list">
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
    <template v-else-if="hasCopies && !isFurniture">
      <BookShelf :copies="copies" />
      <ListPagination
        v-if="totalPages > 1"
        :location-for="(number: number) => libraryLocation(term, number, filters)"
        :page="page"
        :total-pages="totalPages"
        :page-size="SHELF_PAGE_SIZE"
        :total="total"
      />
    </template>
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
        <button type="button" class="button" @click="reload">Tentar novamente</button>
      </template>
    </div>
  </section>
</template>

<style scoped>
.viewing {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 24px;
  margin-top: 16px;
}

.delete-many {
  margin-left: auto;
}

.filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 280px));
  gap: 12px;
  margin-top: 20px;
}

.nothing {
  display: grid;
  justify-items: center;
  gap: 14px;
  text-align: center;
}

.list {
  margin-top: 8px;
}

.status {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  margin-top: 20px;
}
</style>
