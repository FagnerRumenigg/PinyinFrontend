<script setup lang="ts">
// Collections are hidden for now
// import { watch } from 'vue'

// import { getCollection, listCollections } from '@/api/collectionsApi'
// import { useGrowingOptions } from '@/composables/useGrowingOptions'
import type { LibraryFilters, Situation } from '@/router/search'

// import GrowingSelect from './GrowingSelect.vue'

/** What the list is narrowed to. */
const filters = defineModel<LibraryFilters>({ required: true })

const SITUATIONS: { value: Situation; label: string }[] = [
  { value: 'shelf', label: 'No acervo' },
  { value: 'lent', label: 'Emprestado' },
]

// Collections are hidden for now
// // Without the collections, the list still works: the select just has no options
// const {
//   options: collections,
//   hasMore,
//   start,
//   more,
//   include,
// } = useGrowingOptions((page) => listCollections({ page }), getCollection)
// start()
// watch(
//   () => filters.value.collectionId,
//   (chosen) => chosen && include(chosen),
//   { immediate: true },
// )

function choose(change: LibraryFilters) {
  filters.value = { ...filters.value, ...change }
}
</script>

<template>
  <!-- Collections are hidden for now
  <div class="field">
    <label for="collection-filter" class="visually-hidden">Coleção</label>
    <GrowingSelect
      id="collection-filter"
      :model-value="filters.collectionId ?? null"
      :options="collections ?? []"
      :has-more="hasMore"
      empty-label="Todas as coleções"
      more-label="Mais coleções…"
      @update:model-value="choose({ collectionId: $event ?? undefined })"
      @more="more"
    />
  </div>
  -->
  <div class="field">
    <label for="situation-filter" class="visually-hidden">Situação</label>
    <select
      id="situation-filter"
      :value="filters.situation ?? ''"
      @change="
        choose({
          situation: (($event.target as HTMLSelectElement).value as Situation) || undefined,
        })
      "
    >
      <option value="">Todas as situações</option>
      <option v-for="situation in SITUATIONS" :key="situation.value" :value="situation.value">
        {{ situation.label }}
      </option>
    </select>
  </div>
</template>
