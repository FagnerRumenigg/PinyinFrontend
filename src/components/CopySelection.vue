<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import { getCollection } from '@/api/collectionsApi'
import { useCopies } from '@/composables/useCopies'
import { useEscapeKey } from '@/composables/useEscapeKey'
import { useLoaded } from '@/composables/useLoaded'
import { useNotice } from '@/composables/useNotice'
import { useSubmission } from '@/composables/useSubmission'
import { useTypedTerm } from '@/composables/useTypedTerm'
import type { Collection } from '@/types/collection'
import type { CopyListItem, Listing } from '@/types/copy'

import AppIcon from './AppIcon.vue'
import BulkSelection from './BulkSelection.vue'
import CopyPicker from './CopyPicker.vue'
import ErrorNotice from './ErrorNotice.vue'
import FormStatus from './FormStatus.vue'
import LoadFailure from './LoadFailure.vue'

const PAGE_SIZE = 24

/** A screen where copies are marked to enter or to leave a collection. */
const props = defineProps<{
  collectionId: number
  title: string
  subtitle: (name: string) => string
  searchLabel: string
  /** Which copies are offered, besides the search */
  filter: Pick<Listing, 'collectionId' | 'excludedCollectionId'>
  taken?: { label: string; has: (copy: CopyListItem) => boolean }
  note: string
  actionLabel: (count: number) => string
  send: (copyIds: number[]) => Promise<Collection>
  doneMessage: (count: number, name: string) => string
}>()

const router = useRouter()
const { notify } = useNotice()
const back = { name: 'collection', params: { id: props.collectionId } }
const {
  value: collection,
  errorMessage: loadError,
  load,
} = useLoaded(() => getCollection(props.collectionId))
const { copies, hasMore, isLoading, errorMessage, load: loadCopies, loadMore } = useCopies()

const searched = ref('')
const { term, searchAfterPause } = useTypedTerm((typed) => {
  searched.value = typed.trim()
  reload()
})

const selected = ref<number[]>([])
const { isSaving, errorMessage: saveError, fieldErrors, submit } = useSubmission(props.send)
const sendError = computed(() => saveError.value ?? fieldErrors.value.copyIds ?? null)

function reload() {
  const listing: Listing = {
    sort: 'TITLE',
    size: PAGE_SIZE,
    searchAuthors: true,
    ...props.filter,
  }
  return loadCopies(searched.value, { listing })
}

async function confirm() {
  const count = selected.value.length
  const changed = await submit(selected.value)
  if (changed) {
    await router.push(back)
    notify(props.doneMessage(count, changed.name))
  }
}

useEscapeKey(() => router.push(back))
load()
reload()

defineExpose({ reload })
</script>

<template>
  <RouterLink :to="back" class="back">← Voltar à coleção</RouterLink>

  <LoadFailure v-if="loadError" :message="loadError" @retry="load" />
  <p v-else-if="!collection" role="status">Carregando…</p>
  <form v-else @submit.prevent="confirm">
    <h1 class="with-icon"><AppIcon name="layers" /> {{ title }}</h1>
    <p class="subtitle">{{ subtitle(collection.name) }}</p>

    <div class="filters">
      <div class="field search">
        <label for="copy-search" class="visually-hidden">{{ searchLabel }}</label>
        <input
          id="copy-search"
          v-model="term"
          type="search"
          :placeholder="searchLabel"
          @input="searchAfterPause"
          @keydown.enter.prevent
        />
      </div>
      <slot name="filters" />
    </div>

    <FormStatus :message="sendError" />
    <BulkSelection v-model="selected" :query="searched" :filter="filter" :taken="taken" />
    <CopyPicker v-model="selected" :copies="copies" :taken="taken" />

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
      <p v-else-if="!copies.length" role="status">Nenhum exemplar encontrado.</p>
    </div>

    <div class="form-actions">
      <p class="note">{{ note }}</p>
      <RouterLink :to="back" class="button">Cancelar</RouterLink>
      <button type="submit" class="button primary" :disabled="isSaving || !selected.length">
        {{ actionLabel(selected.length) }}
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
