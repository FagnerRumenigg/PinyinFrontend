<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import { getCollection } from '@/api/collectionsApi'
import { useEscapeKey } from '@/composables/useEscapeKey'
import { useLoaded } from '@/composables/useLoaded'
import { useNotice } from '@/composables/useNotice'
import { useSubmission } from '@/composables/useSubmission'
import { useTypedTerm } from '@/composables/useTypedTerm'
import type { Collection } from '@/types/collection'
import type { CopyListItem, SelectionFilter } from '@/types/copy'

import AppIcon from './AppIcon.vue'
import BackLink from './BackLink.vue'
import CopySelector from './CopySelector.vue'
import LoadFailure from './LoadFailure.vue'
import SelectionBar from './SelectionBar.vue'

/** A screen where copies are marked to enter or to leave a collection. */
const props = defineProps<{
  collectionId: number
  title: string
  subtitle: (name: string) => string
  searchLabel: string
  /** Which copies are offered, besides the search */
  filter: SelectionFilter
  taken?: { label: string; has: (copy: CopyListItem) => boolean; exclusion: SelectionFilter }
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

const searched = ref('')
const { term, searchAfterPause } = useTypedTerm((typed) => {
  searched.value = typed.trim()
})

const selected = ref<number[]>([])
const { isSaving, errorMessage: saveError, fieldErrors, submit } = useSubmission(props.send)
const sendError = computed(() => saveError.value ?? fieldErrors.value.copyIds ?? null)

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
</script>

<template>
  <BackLink :to="back" label="Voltar à coleção" />

  <LoadFailure v-if="loadError" :message="loadError" @retry="load" />
  <p v-else-if="!collection" role="status">Carregando…</p>
  <form v-else @submit.prevent="confirm">
    <h1 class="with-icon"><AppIcon name="layers" /> {{ title }}</h1>
    <p class="subtitle">{{ subtitle(collection.name) }}</p>

    <p class="note">{{ note }}</p>

    <SelectionBar
      v-model="selected"
      :action-label="actionLabel(selected.length)"
      :is-blocked="isSaving"
      :back="back"
      :error-message="sendError"
    />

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

    <CopySelector
      v-model="selected"
      :query="searched"
      :filter="filter"
      :taken="taken"
      empty-message="Nenhum exemplar encontrado."
    />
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

.note {
  font-style: italic;
}
</style>
