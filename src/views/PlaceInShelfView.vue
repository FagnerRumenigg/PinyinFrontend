<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { placeInShelf } from '@/api/shelvesApi'
import AppIcon from '@/components/AppIcon.vue'
import BackLink from '@/components/BackLink.vue'
import CopySelector from '@/components/CopySelector.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import SelectionBar from '@/components/SelectionBar.vue'
import ShelfDestinationFields from '@/components/ShelfDestinationFields.vue'
import { copyCountLabel } from '@/composables/collectionLabels'
import { rememberMoment } from '@/composables/copyMoments'
import { focusedShelfId } from '@/composables/shelvesFocus'
import { useEscapeKey } from '@/composables/useEscapeKey'
import { useNotice } from '@/composables/useNotice'
import { useShelfDestination } from '@/composables/useShelfDestination'
import { useSubmission } from '@/composables/useSubmission'
import { useTypedTerm } from '@/composables/useTypedTerm'
import type { SelectionFilter } from '@/types/copy'

const route = useRoute()
const router = useRouter()
const { notify } = useNotice()

const { shelves, hasMoreShelves, moreShelves, shelf, shelfId, rowId, loadError, start } =
  useShelfDestination(Number(route.query.estante) || null, Number(route.query.prateleira) || null)

const onlyUnplaced = ref(true)
const searched = ref('')
const { term, searchAfterPause } = useTypedTerm((typed) => {
  searched.value = typed.trim()
})
const selected = ref<number[]>([])
const filter = computed<SelectionFilter>(() => (onlyUnplaced.value ? { unplaced: true } : {}))

const {
  isSaving,
  errorMessage: saveError,
  fieldErrors,
  submit,
} = useSubmission((copyIds: number[]) => placeInShelf(shelfId.value!, rowId.value!, copyIds))
const sendError = computed(() => saveError.value ?? fieldErrors.value.copyIds ?? null)
const actionLabel = computed(() =>
  selected.value.length ? `Colocar ${copyCountLabel(selected.value.length)}` : 'Colocar',
)

const back = { name: 'library' }

async function place() {
  if (!shelfId.value || !rowId.value) {
    return
  }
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
</script>

<template>
  <BackLink :to="back" label="Voltar" />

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
      :has-more-shelves="hasMoreShelves"
      @more-shelves="moreShelves"
      :shelves="shelves"
      :rows="shelf?.rows ?? []"
    />

    <p class="note">Um livro que já está em outra estante muda para esta.</p>

    <SelectionBar
      v-model="selected"
      :action-label="actionLabel"
      :is-blocked="isSaving || !shelfId || !rowId"
      :back="back"
      :error-message="sendError"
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
        <select id="copy-filter" v-model="onlyUnplaced">
          <option :value="true">Sem estante</option>
          <option :value="false">Todos os exemplares</option>
        </select>
      </div>
    </div>

    <CopySelector
      v-model="selected"
      :query="searched"
      :filter="filter"
      :empty-message="
        onlyUnplaced ? 'Todos os livros já estão em uma estante.' : 'Nenhum exemplar encontrado.'
      "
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
