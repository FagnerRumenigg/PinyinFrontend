<script setup lang="ts">
import { computed, ref, shallowRef, useId, watch } from 'vue'

import { listCollections } from '@/api/collectionsApi'
import ListPagination from '@/components/ListPagination.vue'
import { useNumberedPages } from '@/composables/useNumberedPages'
import { useTypedTerm } from '@/composables/useTypedTerm'
import type { CollectionRef } from '@/types/collection'

const PAGE_SIZE = 10
/** The most the back-end gives at once, far beyond the collections of one book */
const CHOSEN_AT_ONCE = 100

/** Chooses any number of collections; nothing is saved before the copy itself. */
const selected = defineModel<number[]>({ required: true })
defineProps<{ error?: string }>()

const labelId = useId()
const panelId = useId()
const isOpen = ref(false)
const searched = ref('')
const { term, searchAfterPause } = useTypedTerm((typed) => {
  searched.value = typed.trim()
  show(1)
})

const {
  items: collections,
  total,
  totalPages,
  isLoading,
  errorMessage,
  page,
  show,
} = useNumberedPages((index) =>
  listCollections({ query: searched.value, page: index, size: PAGE_SIZE }),
)

// The names of the chosen ones are kept, since they may be on another page
const names = shallowRef<ReadonlyMap<number, string>>(new Map())

function remember(known: CollectionRef[]) {
  names.value = new Map([...names.value, ...known.map(({ id, name }) => [id, name] as const)])
}

watch(collections, remember)

const chosen = computed(() =>
  selected.value
    .flatMap((id) => {
      const name = names.value.get(id)
      return name === undefined ? [] : [{ id, name }]
    })
    .sort((first, second) => first.name.localeCompare(second.name, 'pt-BR')),
)

/** Asks for the names of the ones that were already chosen when the form arrived. */
async function nameChosen() {
  const unknown = selected.value.filter((id) => !names.value.has(id))
  if (unknown.length) {
    remember((await listCollections({ ids: unknown, size: CHOSEN_AT_ONCE })).items)
  }
}

// Without their names, the chosen ones are only not listed above the panel
watch(selected, () => nameChosen().catch(() => {}), { immediate: true })

/** Kept in order, so that marking again does not look like a change. */
function toggle(id: number) {
  const ids = selected.value.includes(id)
    ? selected.value.filter((other) => other !== id)
    : [...selected.value, id]
  selected.value = ids.sort((first, second) => first - second)
}

show(1)
</script>

<template>
  <div class="selector" role="group" :aria-labelledby="labelId" @keydown.esc="isOpen = false">
    <p :id="labelId" class="label">Coleções <small>(opcional)</small></p>

    <ul v-if="chosen.length" class="tags">
      <li v-for="collection in chosen" :key="collection.id">
        {{ collection.name }}
        <button
          type="button"
          :aria-label="`Retirar ${collection.name}`"
          @click="toggle(collection.id)"
        >
          ×
        </button>
      </li>
    </ul>

    <button
      type="button"
      class="opener"
      :aria-expanded="isOpen"
      :aria-controls="panelId"
      @click="isOpen = !isOpen"
    >
      Selecionar coleções
      <span aria-hidden="true">{{ isOpen ? '▴' : '▾' }}</span>
    </button>

    <div v-show="isOpen" :id="panelId" class="panel">
      <p v-if="!total && !searched && !isLoading && !errorMessage">
        Você ainda não criou nenhuma coleção.
      </p>
      <template v-else>
        <input
          v-model="term"
          type="search"
          aria-label="Pesquisar coleções"
          placeholder="Pesquisar coleções"
          @input="searchAfterPause"
          @keydown.enter.prevent
        />
        <template v-if="errorMessage">
          <p class="error">{{ errorMessage }}</p>
          <button type="button" class="button" @click="show(page)">Tentar novamente</button>
        </template>
        <ul v-else>
          <li v-for="collection in collections" :key="collection.id">
            <label>
              <input
                type="checkbox"
                :checked="selected.includes(collection.id)"
                @change="toggle(collection.id)"
              />
              {{ collection.name }}
            </label>
          </li>
        </ul>
        <p v-if="isLoading">Carregando…</p>
        <p v-else-if="!collections.length && searched">Nenhuma coleção encontrada.</p>
        <ListPagination
          v-if="totalPages > 1"
          :page="page"
          :total-pages="totalPages"
          :page-size="PAGE_SIZE"
          :total="total"
          noun="coleções"
          @go="show"
        />
      </template>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-else class="hint">Você também pode organizar depois.</p>
  </div>
</template>

<style scoped>
.selector {
  display: grid;
  gap: 8px;
  overflow-wrap: anywhere;
}

.label {
  font-weight: 700;
}

.label small {
  color: var(--color-text-muted);
  font-size: var(--text-small);
  font-style: italic;
  font-weight: 400;
}

ul {
  list-style: none;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tags li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 6px 2px 14px;
  border: 1px solid var(--color-accent);
  border-radius: 999px;
}

.tags button {
  padding: 0 6px;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.opener {
  display: flex;
  justify-content: space-between;
  padding: 11px 14px;
  border: 1px solid var(--color-text-muted);
  border-radius: 8px;
  background: var(--color-surface);
  cursor: pointer;
}

.panel {
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--color-accent);
  border-radius: 8px;
}

.panel input[type='search'] {
  width: 100%;
  padding: 9px 12px;
  border: 1px solid var(--color-text-muted);
  border-radius: 8px;
  background: var(--color-surface);
}

.panel label {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 4px;
  cursor: pointer;
}

.panel input[type='checkbox'] {
  width: 18px;
  height: 18px;
  accent-color: var(--color-primary);
}
</style>
