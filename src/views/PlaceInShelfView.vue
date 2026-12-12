<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { getShelf, listShelves, placeInShelf } from '@/api/shelvesApi'
import AppIcon from '@/components/AppIcon.vue'
import CopyPicker from '@/components/CopyPicker.vue'
import ErrorNotice from '@/components/ErrorNotice.vue'
import FormStatus from '@/components/FormStatus.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import { copyCountLabel } from '@/composables/collectionLabels'
import { rowLabel } from '@/composables/shelfLabels'
import { useCopies } from '@/composables/useCopies'
import { useEscapeKey } from '@/composables/useEscapeKey'
import { useLoaded } from '@/composables/useLoaded'
import { useNotice } from '@/composables/useNotice'
import { useSubmission } from '@/composables/useSubmission'
import { useTypedTerm } from '@/composables/useTypedTerm'
import type { Listing } from '@/types/copy'

const PAGE_SIZE = 24

const route = useRoute()
const router = useRouter()
const { notify } = useNotice()

const { value: shelves, errorMessage: loadError, load } = useLoaded(listShelves)
const shelfId = ref<number | null>(Number(route.query.estante) || null)
const rowId = ref<number | null>(Number(route.query.prateleira) || null)
const { value: shelf, load: loadShelf } = useLoaded(() => getShelf(shelfId.value!))

const { copies, hasMore, isLoading, errorMessage, load: loadCopies, loadMore } = useCopies()
const onlyUnplaced = ref(true)
const searched = ref('')
const { term, searchAfterPause } = useTypedTerm((typed) => {
  searched.value = typed.trim()
  reload()
})
const selected = ref<number[]>([])

const {
  isSaving,
  errorMessage: saveError,
  fieldErrors,
  submit,
} = useSubmission((copyIds: number[]) => placeInShelf(shelfId.value!, rowId.value!, copyIds))
const sendError = computed(() => saveError.value ?? fieldErrors.value.copyIds ?? null)
const canPlace = computed(() => !!selected.value.length && !!shelfId.value && !!rowId.value)

const back = computed(() =>
  shelfId.value
    ? {
        name: 'shelf',
        params: { id: shelfId.value },
        query: { prateleira: rowId.value ?? undefined },
      }
    : { name: 'shelves' },
)

function reload() {
  const listing: Listing = {
    sort: 'TITLE',
    size: PAGE_SIZE,
    searchAuthors: true,
    ...(onlyUnplaced.value ? { unplaced: true } : {}),
  }
  return loadCopies(searched.value, { listing })
}

/** Rows of the chosen shelf: the first one is chosen while the previous choice does not exist. */
async function chooseShelf() {
  if (!shelfId.value) {
    rowId.value = null
    return
  }
  await loadShelf()
  const rows = shelf.value?.rows ?? []
  if (!rows.some((row) => row.id === rowId.value)) {
    rowId.value = rows[0]?.id ?? null
  }
}

async function place() {
  const count = selected.value.length
  const placed = await submit(selected.value)
  if (placed) {
    await router.push(back.value)
    notify(`${copyCountLabel(count)} na estante “${placed.name}”.`)
  }
}

async function start() {
  await load()
  if (!shelfId.value) {
    shelfId.value = shelves.value?.[0]?.id ?? null
  }
  await chooseShelf()
}

watch(shelfId, () => {
  rowId.value = null
  chooseShelf()
})

useEscapeKey(() => router.push(back.value))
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

    <div class="destination">
      <div class="field">
        <label for="place-shelf">Estante</label>
        <select id="place-shelf" v-model="shelfId">
          <option v-for="option in shelves" :key="option.id" :value="option.id">
            {{ option.name }}
          </option>
        </select>
      </div>
      <div class="field">
        <label for="place-row">Prateleira</label>
        <select id="place-row" v-model="rowId">
          <option v-for="row in shelf?.rows ?? []" :key="row.id" :value="row.id">
            {{ rowLabel(row.position) }}
          </option>
        </select>
      </div>
    </div>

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
.destination,
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 20px;
}

.destination .field,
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
