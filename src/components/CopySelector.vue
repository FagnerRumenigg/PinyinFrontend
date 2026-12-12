<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue'

import { listCopies } from '@/api/copiesApi'
import { holdScreen } from '@/composables/motion'
import { usePagedList } from '@/composables/usePagedList'
import type { CopyListItem, SelectionFilter } from '@/types/copy'

import BulkSelection from './BulkSelection.vue'
import CopyPicker from './CopyPicker.vue'
import ErrorNotice from './ErrorNotice.vue'
import ListPagination from './ListPagination.vue'

const PAGE_SIZE = 24

/** The copies that answer a search, a page at a time, to be marked one by one or many at once. */
const selected = defineModel<number[]>({ required: true })
const props = defineProps<{
  query: string
  /** Which copies are offered, besides the search */
  filter: SelectionFilter
  /** The ones shown but not marked: what says why, and the filter that leaves them out */
  taken?: { label: string; has: (copy: CopyListItem) => boolean; exclusion: SelectionFilter }
  emptyMessage: string
}>()

const {
  items: copies,
  total,
  totalPages,
  isLoading,
  errorMessage,
  load,
} = usePagedList((index: number) =>
  listCopies(index, props.query, {
    sort: 'TITLE',
    size: PAGE_SIZE,
    searchAuthors: true,
    ...props.filter,
  }),
)

/** Starts at one, as the reader counts */
const page = ref(1)

function show(number: number) {
  page.value = number
  return holdScreen(load(number - 1))
}

watch(
  () => JSON.stringify([props.query, props.filter]),
  () => show(1),
  { immediate: true },
)

const list = useTemplateRef('list')

async function turnTo(number: number) {
  await show(number)
  // The new page is read from its first book, not from where the buttons are
  list.value?.scrollIntoView?.({ block: 'start' })
}
</script>

<template>
  <BulkSelection v-model="selected" :query="query" :filter="{ ...filter, ...taken?.exclusion }" />
  <div ref="list" class="list">
    <CopyPicker v-model="selected" :copies="copies" :taken="taken" />
  </div>

  <div class="status">
    <p v-if="isLoading" role="status">Carregando…</p>
    <template v-else-if="errorMessage">
      <ErrorNotice>
        <p>{{ errorMessage }}</p>
      </ErrorNotice>
      <button type="button" class="button" @click="show(page)">Tentar novamente</button>
    </template>
    <p v-else-if="!copies.length" role="status">{{ emptyMessage }}</p>
  </div>

  <ListPagination
    v-if="total"
    :page="page"
    :total-pages="totalPages"
    :page-size="PAGE_SIZE"
    :total="total"
    @go="turnTo"
  />
</template>

<style scoped>
.list {
  margin-top: 16px;
  /* Room for the bar that stays over the top of the window */
  scroll-margin-top: 90px;
}

.status {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
}
</style>
