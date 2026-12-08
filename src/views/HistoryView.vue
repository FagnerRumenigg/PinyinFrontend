<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import ErrorNotice from '@/components/ErrorNotice.vue'
import ListPagination from '@/components/ListPagination.vue'
import RemovedCopyList from '@/components/RemovedCopyList.vue'
import { REASON_LABELS, REASONS, REMOVAL_SORT_OPTIONS } from '@/composables/removalLabels'
import { useRemovals } from '@/composables/useRemovals'
import { useRestore } from '@/composables/useRestore'
import { historyFilters, historyLocation, type HistoryFilters } from '@/router/history'
import type { RemovedCopy } from '@/types/removal'

const PAGE_SIZE = 10
const TYPING_PAUSE_MS = 300

const route = useRoute()
const router = useRouter()
const { removals, total, totalPages, isLoading, errorMessage, load } = useRemovals()
const { isRestoring, restoreError, restore } = useRestore()

const filters = computed(() => historyFilters(route.query))
const hasFilters = computed(() => !!filters.value.term.trim() || filters.value.reason !== null)
const isEmpty = computed(
  () => !isLoading.value && !errorMessage.value && removals.value.length === 0,
)
const noFilters = computed<HistoryFilters>(() => ({
  term: '',
  reason: null,
  sort: filters.value.sort,
  page: 1,
}))

/** Another filter or order starts again from the first page. */
function change(changes: Partial<HistoryFilters>) {
  return router.replace(historyLocation({ ...filters.value, page: 1, ...changes }))
}

const term = ref('')
let timer: ReturnType<typeof setTimeout> | undefined

function searchAfterPause() {
  clearTimeout(timer)
  timer = setTimeout(() => change({ term: term.value }), TYPING_PAUSE_MS)
}
onBeforeUnmount(() => clearTimeout(timer))

async function reload() {
  const { term: query, reason, sort, page } = filters.value
  await load({ page: page - 1, query, reason, sort, size: PAGE_SIZE })
  // Restoring the last one of a page, or an old address, goes back to the first page
  if (page > 1 && isEmpty.value) {
    await change({})
  }
}

async function bringBack({ copy }: RemovedCopy) {
  if (await restore(copy.id, copy.title)) {
    await reload()
  }
}

watch(
  () => route.fullPath,
  () => {
    // The route may already be another screen while this one is still mounted
    if (route.name !== 'history') return
    if (term.value.trim() !== filters.value.term.trim()) {
      term.value = filters.value.term
    }
    reload()
  },
  { immediate: true },
)
</script>

<template>
  <h1>Histórico do acervo</h1>
  <p class="subtitle">Consulte os exemplares que saíram da sua biblioteca.</p>

  <div class="filters">
    <div class="field search">
      <label for="removed-title" class="visually-hidden">Pesquisar exemplares removidos</label>
      <input
        id="removed-title"
        v-model="term"
        type="search"
        placeholder="Pesquisar exemplares removidos"
        @input="searchAfterPause"
      />
    </div>
    <div class="field">
      <label for="removal-reason" class="visually-hidden">Motivo</label>
      <select
        id="removal-reason"
        :value="filters.reason ?? ''"
        @change="change({ reason: (($event.target as HTMLSelectElement).value || null) as never })"
      >
        <option value="">Todos os motivos</option>
        <option v-for="reason in REASONS" :key="reason" :value="reason">
          {{ REASON_LABELS[reason] }}
        </option>
      </select>
    </div>
    <div class="field">
      <label for="removal-order" class="visually-hidden">Ordenar por</label>
      <select
        id="removal-order"
        :value="filters.sort"
        @change="change({ sort: ($event.target as HTMLSelectElement).value as never })"
      >
        <option v-for="option in REMOVAL_SORT_OPTIONS" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
    </div>
  </div>

  <ErrorNotice v-if="restoreError" class="failure">
    <p>{{ restoreError }}</p>
  </ErrorNotice>

  <div v-if="errorMessage" class="card centered">
    <ErrorNotice>
      <p>{{ errorMessage }}</p>
    </ErrorNotice>
    <button type="button" class="button primary" @click="reload">Tentar novamente</button>
  </div>
  <div v-else-if="isEmpty && hasFilters" class="card centered">
    <h2>Nenhum exemplar removido com esses filtros</h2>
    <RouterLink :to="historyLocation(noFilters)" class="button">Limpar filtros</RouterLink>
  </div>
  <div v-else-if="isEmpty" class="card centered">
    <h2>Nenhum exemplar saiu do acervo</h2>
    <p>Quando você remover um exemplar, ele aparece aqui e pode ser restaurado.</p>
  </div>
  <p v-else-if="removals.length === 0" role="status">Carregando…</p>
  <div v-else class="card">
    <RemovedCopyList :removals="removals" :is-restoring="isRestoring" @restore="bringBack" />
    <ListPagination
      :location-for="(page: number) => historyLocation({ ...filters, page })"
      :page="filters.page"
      :total-pages="totalPages"
      :page-size="PAGE_SIZE"
      :total="total"
    />
  </div>

  <p class="hint about">
    Restaurar recupera o mesmo exemplar, com suas informações e seu histórico. Uma nova compra deve
    ser cadastrada como outro exemplar.
  </p>
</template>

<style scoped>
.filters {
  display: grid;
  grid-template-columns: minmax(220px, 2fr) repeat(2, minmax(180px, 1fr));
  gap: 18px;
  margin-top: 24px;
}

@media (max-width: 1000px) {
  .filters {
    grid-template-columns: 1fr;
  }
}

.failure {
  margin-top: 18px;
}

.centered {
  display: grid;
  justify-items: center;
  gap: 14px;
  text-align: center;
}

.about {
  margin-top: 18px;
}
</style>
