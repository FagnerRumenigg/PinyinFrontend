<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { abandonWish, countWishes, listWishes, resumeWish } from '@/api/wishesApi'
import AppIcon from '@/components/AppIcon.vue'
import ButtonContent from '@/components/ButtonContent.vue'
import DeleteWishDialog from '@/components/DeleteWishDialog.vue'
import ErrorNotice from '@/components/ErrorNotice.vue'
import ListPagination from '@/components/ListPagination.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import WishRow from '@/components/WishRow.vue'
import { useLoaded } from '@/composables/useLoaded'
import { useNotice } from '@/composables/useNotice'
import { usePagedList } from '@/composables/usePagedList'
import { useSubmission } from '@/composables/useSubmission'
import { useTypedTerm } from '@/composables/useTypedTerm'
import { WISH_SORT_OPTIONS, WISH_TABS } from '@/composables/wishLabels'
import { wishesLocation, wishFilters, type WishFilters } from '@/router/wishes'
import type { Wish } from '@/types/wish'

const PAGE_SIZE = 10

const route = useRoute()
const router = useRouter()
const { notify } = useNotice()
const { items: wishes, total, totalPages, isLoading, errorMessage, load } = usePagedList(listWishes)
const { value: counts, load: loadCounts } = useLoaded(countWishes)
// Giving up and taking back differ only in what is sent
const {
  isSaving: isBusy,
  errorMessage: actionError,
  submit,
} = useSubmission(async (action: () => Promise<unknown>) => {
  await action()
  return true
})
const removed = shallowRef<Wish | null>(null)

const filters = computed(() => wishFilters(route.query))
const tab = computed(() => WISH_TABS.find(({ status }) => status === filters.value.status)!)
const isEmpty = computed(() => !isLoading.value && !errorMessage.value && !wishes.value.length)

/** Another tab, search or order starts again from the first page. */
function change(changes: Partial<WishFilters>) {
  return router.replace(wishesLocation({ ...filters.value, page: 1, ...changes }))
}

const { term, searchAfterPause, follow } = useTypedTerm((typed) => change({ term: typed }))

async function reload() {
  const { term: query, status, sort, page } = filters.value
  loadCounts()
  await load({ page: page - 1, query, status, sort, size: PAGE_SIZE })
  // Taking away the last one of a page, or an old address, goes back to the first page
  if (page > 1 && isEmpty.value) {
    await change({})
  }
}

async function act(action: () => Promise<unknown>, confirmation: string) {
  if (await submit(action)) {
    notify(confirmation)
    await reload()
  }
}

async function finishRemoval() {
  notify(`O desejo “${removed.value?.title}” foi excluído.`)
  removed.value = null
  await reload()
}

watch(
  () => route.fullPath,
  () => {
    // The route may already be another screen while this one is still mounted
    if (route.name !== 'wishes') return
    follow(filters.value.term)
    reload()
  },
  { immediate: true },
)
</script>

<template>
  <section>
    <div class="heading">
      <div>
        <h1 class="with-icon"><AppIcon name="cart" /> Quero comprar</h1>
        <p class="subtitle">Guarde os livros que você quer trazer para a biblioteca.</p>
      </div>
      <RouterLink :to="{ name: 'wish-add' }" class="button">
        <ButtonContent icon="newWish" label="Adicionar desejo" />
      </RouterLink>
    </div>

    <nav class="tabs" aria-label="Situação dos desejos">
      <RouterLink
        v-for="{ status, label } in WISH_TABS"
        :key="status"
        :to="wishesLocation({ ...filters, status, page: 1 })"
        :class="{ active: status === filters.status }"
        :aria-current="status === filters.status ? 'true' : undefined"
      >
        {{ label }}
        <template v-if="status === 'PENDING' && counts">({{ counts.pending }})</template>
      </RouterLink>
    </nav>

    <div class="filters">
      <div class="field">
        <label for="wish-search" class="visually-hidden">Pesquisar desejos</label>
        <input
          id="wish-search"
          v-model="term"
          type="search"
          placeholder="Pesquisar desejos"
          @input="searchAfterPause"
        />
      </div>
      <div class="field">
        <label for="wish-order" class="visually-hidden">Ordenar por</label>
        <select
          id="wish-order"
          :value="filters.sort"
          @change="change({ sort: ($event.target as HTMLSelectElement).value as never })"
        >
          <option v-for="option in WISH_SORT_OPTIONS" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
      </div>
    </div>

    <ErrorNotice v-if="actionError">
      <p>{{ actionError }}</p>
    </ErrorNotice>

    <LoadFailure v-if="errorMessage" :message="errorMessage" @retry="reload" />
    <p v-else-if="isEmpty" class="card" role="status">
      {{ filters.term.trim() ? `Nenhum desejo encontrado para “${filters.term}”.` : tab.empty }}
    </p>
    <p v-else-if="!wishes.length" role="status">Carregando…</p>
    <div v-else class="card list">
      <ul>
        <WishRow
          v-for="wish in wishes"
          :key="wish.id"
          :wish="wish"
          :is-busy="isBusy"
          @abandon="act(() => abandonWish(wish.id), `Você desistiu de “${wish.title}”.`)"
          @resume="act(() => resumeWish(wish.id), `“${wish.title}” voltou para os pendentes.`)"
          @remove="removed = wish"
        />
      </ul>
      <ListPagination
        :location-for="(page: number) => wishesLocation({ ...filters, page })"
        :page="filters.page"
        :total-pages="totalPages"
        :page-size="PAGE_SIZE"
        :total="total"
        noun="desejos"
      />
    </div>

    <p class="footnote">
      Desejos não entram na contagem do acervo. Ao adquirir, você cadastra um exemplar.
    </p>

    <DeleteWishDialog
      v-if="removed"
      :wish="removed"
      @close="removed = null"
      @deleted="finishRemoval"
    />
  </section>
</template>

<style scoped>
.heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.tabs {
  display: flex;
  gap: 8px;
  margin-top: 24px;
  border-bottom: 1px solid var(--color-accent);
}

.tabs a {
  padding: 10px 28px;
  border-bottom: 3px solid transparent;
  border-radius: 8px 8px 0 0;
  color: var(--color-text);
  font-weight: 700;
  text-decoration: none;
}

.tabs a.active {
  border-bottom-color: var(--color-primary);
  background: var(--color-surface);
}

.filters {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(180px, 1fr);
  gap: 18px;
  margin: 20px 0 0;
}

.list {
  margin-top: 16px;
  padding-block: 8px;
}

.list ul {
  list-style: none;
}

section > .card {
  margin-top: 16px;
}
</style>
