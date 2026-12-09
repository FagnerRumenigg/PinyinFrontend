<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { ApiError } from '@/api/ApiError'
import { listLoanHistory, listLoans } from '@/api/loansApi'
import ErrorNotice from '@/components/ErrorNotice.vue'
import ListPagination from '@/components/ListPagination.vue'
import LoanTable from '@/components/LoanTable.vue'
import ReturnCopyDialog from '@/components/ReturnCopyDialog.vue'
import { OUTCOME_LABELS, OUTCOMES, STATUS_LABELS, STATUSES } from '@/composables/loanLabels'
import { useNotice } from '@/composables/useNotice'
import { usePagedList } from '@/composables/usePagedList'
import { useTypedTerm } from '@/composables/useTypedTerm'
import { loanFilters, loanLocation, type LoanFilters } from '@/router/loans'
import type { LoanedCopy } from '@/types/loan'

const PAGE_SIZE = 10

const route = useRoute()
const router = useRouter()
const { notify } = useNotice()

const filters = computed(() => loanFilters(route.query))
const { items, total, totalPages, isLoading, errorMessage, load } = usePagedList(
  (current: LoanFilters) => {
    const search = { page: current.page - 1, query: current.term, size: PAGE_SIZE }
    return current.isHistory
      ? listLoanHistory({ ...search, outcome: current.outcome })
      : listLoans({ ...search, status: current.status })
  },
)

// Rows of one tab must not be read with the columns of the other
const loadedTab = ref(false)
const rows = computed(() => (loadedTab.value === filters.value.isHistory ? items.value : []))

const hasFilters = computed(
  () => !!(filters.value.term.trim() || filters.value.status || filters.value.outcome),
)
const isEmpty = computed(() => !isLoading.value && !errorMessage.value && rows.value.length === 0)

/** Shown in the tab of the open loans, whatever is being filtered. */
const openCount = ref<number | null>(null)

async function countOpen() {
  try {
    const page = await listLoans({ page: 0, query: '', status: null, size: 1 })
    openCount.value = page.totalElements
  } catch (error) {
    // The list itself already tells what went wrong
    if (!(error instanceof ApiError)) {
      throw error
    }
    openCount.value = null
  }
}

/** Another filter starts again from the first page. */
function change(changes: Partial<LoanFilters>) {
  return router.replace(loanLocation({ ...filters.value, page: 1, ...changes }))
}

const { term, searchAfterPause, follow } = useTypedTerm((typed) => change({ term: typed }))

function chooseFilter(event: Event) {
  const value = (event.target as HTMLSelectElement).value || null
  change(filters.value.isHistory ? { outcome: value as never } : { status: value as never })
}

async function reload() {
  const current = filters.value
  await load(current)
  loadedTab.value = current.isHistory
  // Returning the last one of a page, or an old address, goes back to the first page
  if (current.page > 1 && isEmpty.value) {
    await change({})
  }
}

const returning = shallowRef<LoanedCopy | null>(null)

async function finishReturn() {
  const title = returning.value?.copy.title
  returning.value = null
  notify(`Devolução de “${title}” registrada.`)
  await Promise.all([reload(), countOpen()])
}

watch(
  () => route.fullPath,
  () => {
    // The route may already be another screen while this one is still mounted
    if (route.name !== 'loans') return
    follow(filters.value.term)
    reload()
  },
  { immediate: true },
)
countOpen()
</script>

<template>
  <h1>Emprestados</h1>
  <p class="subtitle">
    {{
      filters.isHistory
        ? 'Consulte os empréstimos encerrados da sua biblioteca.'
        : 'Acompanhe com quem estão seus livros.'
    }}
  </p>

  <nav class="tabs" aria-label="Empréstimos">
    <RouterLink :to="loanLocation()" :aria-current="filters.isHistory ? undefined : 'page'">
      Em aberto<template v-if="openCount !== null"> ({{ openCount }})</template>
    </RouterLink>
    <RouterLink
      :to="loanLocation({ isHistory: true })"
      :aria-current="filters.isHistory ? 'page' : undefined"
    >
      Histórico
    </RouterLink>
  </nav>

  <div class="filters">
    <div class="field">
      <label for="loan-term" class="visually-hidden">Filtrar por livro ou pessoa</label>
      <input
        id="loan-term"
        v-model="term"
        type="search"
        placeholder="Filtrar por livro ou pessoa"
        @input="searchAfterPause"
      />
    </div>
    <div class="field">
      <label for="loan-filter" class="visually-hidden">Situação</label>
      <select
        id="loan-filter"
        :value="filters.status ?? filters.outcome ?? ''"
        @change="chooseFilter"
      >
        <template v-if="filters.isHistory">
          <option value="">Todos os encerramentos</option>
          <option v-for="outcome in OUTCOMES" :key="outcome" :value="outcome">
            {{ OUTCOME_LABELS[outcome] }}
          </option>
        </template>
        <template v-else>
          <option value="">Todas as situações</option>
          <option v-for="status in STATUSES" :key="status" :value="status">
            {{ STATUS_LABELS[status] }}
          </option>
        </template>
      </select>
    </div>
  </div>

  <div v-if="errorMessage" class="card centered">
    <ErrorNotice>
      <p>{{ errorMessage }}</p>
    </ErrorNotice>
    <button type="button" class="button primary" @click="reload">Tentar novamente</button>
  </div>
  <div v-else-if="isEmpty && hasFilters" class="card centered">
    <h2>Nenhum empréstimo com esses filtros</h2>
    <RouterLink :to="loanLocation({ isHistory: filters.isHistory })" class="button">
      Limpar filtros
    </RouterLink>
  </div>
  <div v-else-if="isEmpty" class="card centered">
    <h2>{{ filters.isHistory ? 'Nenhum empréstimo encerrado' : 'Nenhum livro emprestado' }}</h2>
    <p v-if="!filters.isHistory">
      Para emprestar, abra os detalhes de um exemplar e escolha Emprestar.
    </p>
  </div>
  <p v-else-if="rows.length === 0" role="status">Carregando…</p>
  <div v-else class="card">
    <LoanTable :loans="rows" :is-history="filters.isHistory" @give-back="returning = $event" />
    <ListPagination
      :location-for="(page: number) => loanLocation({ ...filters, page })"
      :page="filters.page"
      :total-pages="totalPages"
      :page-size="PAGE_SIZE"
      :total="total"
    />
  </div>

  <p class="hint about">
    {{
      filters.isHistory
        ? 'O histórico preserva também os empréstimos encerrados sem devolução.'
        : 'Sem prazo definido? O empréstimo continua em aberto até você registrar a devolução.'
    }}
  </p>

  <ReturnCopyDialog
    v-if="returning"
    :copy="returning.copy"
    :loan="returning.loan"
    @close="returning = null"
    @returned="finishReturn"
  />
</template>

<style scoped>
.tabs {
  display: flex;
  gap: 8px;
  margin-top: 22px;
  border-bottom: 1px solid var(--color-accent);
}

.tabs a {
  padding: 10px 28px;
  border-bottom: 3px solid transparent;
  border-radius: 10px 10px 0 0;
  color: var(--color-text);
  text-decoration: none;
}

.tabs a[aria-current='page'] {
  border-bottom-color: var(--color-emphasis);
  background: var(--color-selected);
  color: var(--color-selected-text);
  font-weight: 700;
}

.filters {
  display: grid;
  grid-template-columns: minmax(220px, 2fr) minmax(200px, 1fr);
  gap: 18px;
  margin-top: 18px;
}

@media (max-width: 900px) {
  .filters {
    grid-template-columns: 1fr;
  }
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
