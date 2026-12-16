<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { ApiError } from '@/api/ApiError'
import { getCollection, moveInCollection } from '@/api/collectionsApi'
import ActionMenu from '@/components/ActionMenu.vue'
import AppIcon from '@/components/AppIcon.vue'
import BackLink from '@/components/BackLink.vue'
import ButtonContent from '@/components/ButtonContent.vue'
import BookShelf from '@/components/BookShelf.vue'
import CollectionDialog from '@/components/CollectionDialog.vue'
import CopyList from '@/components/CopyList.vue'
import DeleteCollectionDialog from '@/components/DeleteCollectionDialog.vue'
import ErrorNotice from '@/components/ErrorNotice.vue'
import ListPagination from '@/components/ListPagination.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import MoveToPositionDialog from '@/components/MoveToPositionDialog.vue'
import ViewToggle from '@/components/ViewToggle.vue'
import { copyCountLabel } from '@/composables/collectionLabels'
import { remembered } from '@/composables/remembered'
import { movedTo } from '@/composables/reorder'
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
const { copies, total, totalPages, isLoading, errorMessage, load: loadCopies } = useCopies()
const { mode } = useLibraryView()

const applied = computed(() => searchTerm(route.query).trim())
const page = computed(() => pageInAddress(route.query))
const isList = computed(() => mode.value === 'list')
const pageSize = computed(() => (isList.value ? LIST_PAGE_SIZE : SHELF_PAGE_SIZE))
const { term, searchAfterPause, follow } = useTypedTerm((typed) =>
  router.replace(collectionLocation(id, typed)),
)

// The order is a choice for each collection
const order = remembered<'DEFAULT' | 'MANUAL'>(`collectionOrder:${id}`, ['DEFAULT', 'MANUAL'])
const isManual = computed(() => order.value === 'MANUAL')
// What a search shows are not neighbors in the order, so it cannot be changed there
const isSortable = computed(() => isManual.value && !applied.value)
const askedId = ref<number | null>(null)
const asked = computed(() => copies.value.find((copy) => copy.id === askedId.value))
const moveError = ref<string | null>(null)
const offset = computed(() => (page.value - 1) * pageSize.value)
let lastMove = Promise.resolve()

const isEditing = ref(false)
const isDeleting = ref(false)

async function reloadCopies() {
  follow(applied.value)
  const listing: Listing = {
    sort: isManual.value ? 'MANUAL' : isList.value ? 'TITLE' : 'SHELF',
    size: pageSize.value,
    collectionId: id,
    searchAuthors: true,
  }
  await loadCopies(applied.value, { page: page.value - 1, listing })
  // An address beyond the last page goes back to the first one
  if (page.value > 1 && !copies.value.length && !isLoading.value && !errorMessage.value) {
    await router.replace(collectionLocation(id, applied.value))
  }
}

/** The moves are sent one after the other, in the order they were made. */
function move(copyId: number, index: number) {
  lastMove = lastMove.then(() => moveNow(copyId, index))
  return lastMove
}

async function moveNow(copyId: number, index: number) {
  const target = offset.value + index
  const copy = copies.value.find((candidate) => candidate.id === copyId)
  if (!copy || target < 0 || target >= total.value) {
    return
  }
  const staysInPage = index >= 0 && index < copies.value.length
  // Within the page the book is already shown in its new place while it is saved
  if (staysInPage) {
    copies.value = movedTo(copies.value, copyId, index)
  }
  moveError.value = null
  try {
    await moveInCollection(id, copyId, target)
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error
    }
    moveError.value = error.message
    await reloadCopies()
    return
  }
  if (!staysInPage) {
    await reloadCopies()
    notify(`“${copy.title}” foi para a posição ${target + 1}.`)
  }
}

async function moveAsked(position: number) {
  const copyId = askedId.value!
  askedId.value = null
  await move(copyId, position - 1 - offset.value)
}

function chooseOrder() {
  if (page.value > 1) {
    return router.replace(collectionLocation(id, applied.value))
  }
  return reloadCopies()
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
  <BackLink :to="{ name: 'collections' }" label="Voltar às coleções" />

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
          <ButtonContent icon="addBooks" label="Adicionar exemplares" />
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
      <div class="field">
        <label for="collection-order" class="visually-hidden">Ordem dos exemplares</label>
        <select id="collection-order" v-model="order" @change="chooseOrder">
          <option value="DEFAULT">Ordem padrão</option>
          <option value="MANUAL">Minha ordem</option>
        </select>
      </div>
      <ViewToggle v-model="mode" />
    </div>

    <p v-if="isManual && copies.length" class="tip">
      {{
        isSortable
          ? isList
            ? 'Arraste para reorganizar, ou use Alt + ↑ ↓. “Mover” leva a outra página.'
            : 'Arraste para reorganizar, ou use Alt + ← →. O botão direito leva a outra página.'
          : 'Limpe a pesquisa para reorganizar.'
      }}
    </p>
    <ErrorNotice v-if="moveError">
      <p>{{ moveError }}</p>
    </ErrorNotice>

    <div v-if="copies.length && isList" class="card list">
      <CopyList
        :copies="copies"
        :sortable="isSortable"
        @move="move"
        @ask-position="askedId = $event"
      />
      <ListPagination
        :location-for="(number: number) => collectionLocation(id, applied, number)"
        :page="page"
        :total-pages="totalPages"
        :page-size="LIST_PAGE_SIZE"
        :total="total"
      />
    </div>
    <template v-else-if="copies.length">
      <BookShelf
        :copies="copies"
        :sortable="isSortable"
        @move="move"
        @ask-position="askedId = $event"
      />
      <ListPagination
        v-if="totalPages > 1"
        :location-for="(number: number) => collectionLocation(id, applied, number)"
        :page="page"
        :total-pages="totalPages"
        :page-size="SHELF_PAGE_SIZE"
        :total="total"
      />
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
        <button type="button" class="button" @click="reloadCopies">Tentar novamente</button>
      </template>
    </div>

    <p class="footnote">Adicionar ou retirar desta coleção não altera o restante do seu acervo.</p>

    <MoveToPositionDialog
      v-if="asked"
      :title="asked.title"
      :position="offset + copies.indexOf(asked) + 1"
      :total="total"
      @close="askedId = null"
      @move="moveAsked"
    />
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
  font-size: var(--text-large);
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
