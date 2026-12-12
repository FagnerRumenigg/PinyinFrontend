<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { placeInShelf } from '@/api/shelvesApi'
import AppIcon from '@/components/AppIcon.vue'
import BulkSelection from '@/components/BulkSelection.vue'
import CopyPicker from '@/components/CopyPicker.vue'
import ErrorNotice from '@/components/ErrorNotice.vue'
import FormStatus from '@/components/FormStatus.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import ShelfDestinationFields from '@/components/ShelfDestinationFields.vue'
import { copyCountLabel } from '@/composables/collectionLabels'
import { rememberMoment } from '@/composables/copyMoments'
import { focusedShelfId } from '@/composables/shelvesFocus'
import { useCopies } from '@/composables/useCopies'
import { useEscapeKey } from '@/composables/useEscapeKey'
import { useNotice } from '@/composables/useNotice'
import { useShelfDestination } from '@/composables/useShelfDestination'
import { useSubmission } from '@/composables/useSubmission'
import { useTypedTerm } from '@/composables/useTypedTerm'
import type { Listing } from '@/types/copy'

const PAGE_SIZE = 24

const route = useRoute()
const router = useRouter()
const { notify } = useNotice()

const { shelves, shelf, shelfId, rowId, loadError, start } = useShelfDestination(
  Number(route.query.estante) || null,
  Number(route.query.prateleira) || null,
)

const { copies, hasMore, isLoading, errorMessage, load: loadCopies, loadMore } = useCopies()
const onlyUnplaced = ref(true)
const searched = ref('')
const { term, searchAfterPause } = useTypedTerm((typed) => {
  searched.value = typed.trim()
  reload()
})
const selected = ref<number[]>([])
const filter = computed<Pick<Listing, 'unplaced'>>(() =>
  onlyUnplaced.value ? { unplaced: true } : {},
)

const {
  isSaving,
  errorMessage: saveError,
  fieldErrors,
  submit,
} = useSubmission((copyIds: number[]) => placeInShelf(shelfId.value!, rowId.value!, copyIds))
const sendError = computed(() => saveError.value ?? fieldErrors.value.copyIds ?? null)
const canPlace = computed(() => !!selected.value.length && !!shelfId.value && !!rowId.value)

const back = { name: 'library' }

function reload() {
  const listing: Listing = {
    sort: 'TITLE',
    size: PAGE_SIZE,
    searchAuthors: true,
    ...filter.value,
  }
  return loadCopies(searched.value, { listing })
}

async function place() {
  const count = selected.value.length
  const placed = await submit(selected.value)
  if (placed) {
    focusedShelfId.value = placed.id
    selected.value.forEach((id) => rememberMoment(id, 'arrived'))
    await router.push(back)
    notify(`${copyCountLabel(count)} na estante “${placed.name}”.`)
  }
}

useEscapeKey(() => router.push(back))
start()
reload()
</script>

<template>
  <RouterLink :to="back" class="back">← Voltar</RouterLink>

  <LoadFailure v-if="loadError" :message="loadError" @retry="start" />
  <p v-else-if="!shelves" role="status">Carregando…</p>
  <section v-else-if="!shelves.length">
    <h1 class="with-icon"><AppIcon name="shelf" /> Colocar livros na estante</h1>
    <p class="card" role="status">Crie uma estante antes de colocar livros nela.</p>
  </section>
  <form v-else @submit.prevent="place">
    <h1 class="with-icon"><AppIcon name="shelf" /> Colocar livros na estante</h1>
    <p class="subtitle">Os livros entram no fim da prateleira escolhida.</p>

    <ShelfDestinationFields
      v-model:shelf-id="shelfId"
      v-model:row-id="rowId"
      :shelves="shelves"
      :rows="shelf?.rows ?? []"
    />

    <div class="filters">
      <div class="field search">
        <label for="copy-search" class="visually-hidden">Pesquisar por título, autor ou ISBN</label>
        <input
          id="copy-search"
          v-model="term"
          type="search"
          placeholder="Pesquisar por título, autor ou ISBN"
          @input="searchAfterPause"
          @keydown.enter.prevent
        />
      </div>
      <div class="field">
        <label for="copy-filter" class="visually-hidden">Quais exemplares mostrar</label>
        <select id="copy-filter" v-model="onlyUnplaced" @change="reload">
          <option :value="true">Sem estante</option>
          <option :value="false">Todos os exemplares</option>
        </select>
      </div>
    </div>

    <FormStatus :message="sendError" />
    <BulkSelection v-model="selected" :query="searched" :filter="filter" />
    <CopyPicker v-model="selected" :copies="copies" />

    <div class="status">
      <p v-if="isLoading" role="status">Carregando…</p>
      <template v-else-if="errorMessage">
        <ErrorNotice>
          <p>{{ errorMessage }}</p>
        </ErrorNotice>
        <button type="button" class="button" @click="copies.length ? loadMore() : reload()">
          Tentar novamente
        </button>
      </template>
      <button v-else-if="hasMore" type="button" class="button" @click="loadMore">
        Carregar mais
      </button>
      <p v-else-if="!copies.length" role="status">
        {{
          onlyUnplaced ? 'Todos os livros já estão em uma estante.' : 'Nenhum exemplar encontrado.'
        }}
      </p>
    </div>

    <div class="form-actions">
      <p class="note">Um livro que já está em outra estante muda para esta.</p>
      <RouterLink :to="back" class="button">Cancelar</RouterLink>
      <button type="submit" class="button primary" :disabled="isSaving || !canPlace">
        {{ selected.length ? `Colocar ${copyCountLabel(selected.length)}` : 'Colocar' }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 20px;
}

.search {
  flex: 1 1 260px;
}

.status {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
}

.note {
  flex: 1 1 260px;
  font-style: italic;
}
</style>
