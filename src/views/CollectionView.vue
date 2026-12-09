<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { getCollection } from '@/api/collectionsApi'
import ActionMenu from '@/components/ActionMenu.vue'
import AppIcon from '@/components/AppIcon.vue'
import BookShelf from '@/components/BookShelf.vue'
import CollectionDialog from '@/components/CollectionDialog.vue'
import CopyList from '@/components/CopyList.vue'
import DeleteCollectionDialog from '@/components/DeleteCollectionDialog.vue'
import ErrorNotice from '@/components/ErrorNotice.vue'
import ListPagination from '@/components/ListPagination.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import ViewToggle from '@/components/ViewToggle.vue'
import { copyCountLabel } from '@/composables/collectionLabels'
import { useCopies } from '@/composables/useCopies'
import { useLibraryView } from '@/composables/useLibraryView'
import { useLoaded } from '@/composables/useLoaded'
import { useNotice } from '@/composables/useNotice'
import { useTypedTerm } from '@/composables/useTypedTerm'
import { collectionLocation } from '@/router/collections'
import { pageInAddress, searchTerm } from '@/router/search'
import type { Listing } from '@/types/copy'

const LIST_PAGE_SIZE = 10
const SHELF_PAGE_SIZE = 24

const route = useRoute()
const router = useRouter()
const id = Number(route.params.id)
const { notify } = useNotice()

const { value: collection, errorMessage: loadError, load } = useLoaded(() => getCollection(id))
const {
  copies,
  total,
  totalPages,
  hasMore,
  isLoading,
  errorMessage,
  load: loadCopies,
  loadMore,
} = useCopies()
const { mode } = useLibraryView()

const applied = computed(() => searchTerm(route.query).trim())
const page = computed(() => pageInAddress(route.query))
const isList = computed(() => mode.value === 'list')
const { term, searchAfterPause, follow } = useTypedTerm((typed) =>
  router.replace(collectionLocation(id, typed)),
)

const isEditing = ref(false)
const isDeleting = ref(false)

/** The shelf grows page by page; the list shows one page at a time. */
function reloadCopies() {
  follow(applied.value)
  const listing: Listing = {
    sort: isList.value ? 'TITLE' : 'SHELF',
    size: isList.value ? LIST_PAGE_SIZE : SHELF_PAGE_SIZE,
    collectionId: id,
    searchAuthors: true,
  }
  return loadCopies(applied.value, { page: isList.value ? page.value - 1 : 0, listing })
}

/** Retries what failed: the next page of the shelf, or everything that is on screen. */
function retry() {
  return copies.value.length ? loadMore() : reloadCopies()
}

async function finishEdit() {
  isEditing.value = false
  await load()
}

async function finishDelete() {
  const name = collection.value?.name
  isDeleting.value = false
  await router.push({ name: 'collections' })
  notify(`A coleção “${name}” foi excluída.`)
}

// The route may already be another screen while this one is still mounted
watch([applied, page, mode], () => route.name === 'collection' && reloadCopies())
load()
reloadCopies()
</script>

<template>
  <RouterLink :to="{ name: 'collections' }" class="back">← Voltar às coleções</RouterLink>

  <LoadFailure v-if="loadError" :message="loadError" @retry="load" />
  <p v-else-if="!collection" role="status">Carregando…</p>
  <section v-else>
    <div class="heading">
      <div class="about">
        <h1 class="with-icon"><AppIcon name="layers" /> {{ collection.name }}</h1>
        <p v-if="collection.description" class="description">{{ collection.description }}</p>
        <p>{{ copyCountLabel(collection.copyCount) }}</p>
      </div>
      <div class="actions">
        <button type="button" class="button" @click="isEditing = true">Editar coleção</button>
        <RouterLink :to="{ name: 'collection-add', params: { id } }" class="button primary">
          <AppIcon name="plus" />
          Adicionar exemplares
        </RouterLink>
        <ActionMenu label="Mais ações da coleção">
          <button type="button" @click="isDeleting = true">Excluir coleção</button>
        </ActionMenu>
      </div>
    </div>

    <div class="tools">
      <div class="field search">
        <label for="copy-search" class="visually-hidden">Pesquisar nesta coleção</label>
        <input
          id="copy-search"
          v-model="term"
          type="search"
          placeholder="Pesquisar nesta coleção"
          @input="searchAfterPause"
        />
      </div>
      <RouterLink
        v-if="collection.copyCount"
        :to="{ name: 'collection-organize', params: { id } }"
        class="button"
      >
        Organizar exemplares
      </RouterLink>
      <ViewToggle v-model="mode" />
    </div>

    <div v-if="copies.length && isList" class="card list">
      <CopyList :copies="copies" />
      <ListPagination
        :location-for="(number: number) => collectionLocation(id, applied, number)"
        :page="page"
        :total-pages="totalPages"
        :page-size="LIST_PAGE_SIZE"
        :total="total"
      />
    </div>
    <template v-else-if="copies.length">
      <BookShelf :copies="copies" />
      <p class="tip">Clique em um livro para abrir os detalhes do exemplar.</p>
    </template>
    <p v-else-if="!isLoading && !errorMessage" class="card" role="status">
      {{
        applied
          ? `Nenhum exemplar desta coleção para “${applied}”.`
          : 'Esta coleção ainda não tem exemplares.'
      }}
    </p>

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

    <p class="footnote">Adicionar ou retirar desta coleção não altera o restante do seu acervo.</p>

    <CollectionDialog
      v-if="isEditing"
      :collection="collection"
      @close="isEditing = false"
      @saved="finishEdit"
    />
    <DeleteCollectionDialog
      v-if="isDeleting"
      :collection="collection"
      @close="isDeleting = false"
      @deleted="finishDelete"
    />
  </section>
</template>

<style scoped>
.heading,
.tools,
.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}

.heading {
  justify-content: space-between;
}

.about {
  min-width: 0;
  overflow-wrap: anywhere;
}

.description {
  font-size: 1.2rem;
  font-style: italic;
}

.tools {
  margin-top: 20px;
}

.search {
  flex: 1 1 260px;
}

.list {
  margin-top: 16px;
  padding: 16px 20px;
}

.tip {
  font-style: italic;
  text-align: center;
}

.status {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  margin-top: 20px;
}
</style>
