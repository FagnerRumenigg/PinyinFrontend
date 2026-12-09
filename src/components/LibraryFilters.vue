<script setup lang="ts">
import { listCollections } from '@/api/collectionsApi'
import { useLoaded } from '@/composables/useLoaded'
import type { LibraryFilters, Situation } from '@/router/search'

/** The collection and the situation the list is narrowed to. */
const filters = defineModel<LibraryFilters>({ required: true })

const SITUATIONS: { value: Situation; label: string }[] = [
  { value: 'shelf', label: 'No acervo' },
  { value: 'lent', label: 'Emprestado' },
]

// Without the collections, the list still works: the select just has no options
const { value: collections, load } = useLoaded(() => listCollections())
load()

function choose(change: LibraryFilters) {
  filters.value = { ...filters.value, ...change }
}
</script>

<template>
  <div class="field">
    <label for="collection-filter" class="visually-hidden">Coleção</label>
    <select
      id="collection-filter"
      :value="filters.collectionId ?? ''"
      @change="
        choose({ collectionId: Number(($event.target as HTMLSelectElement).value) || undefined })
      "
    >
      <option value="">Todas as coleções</option>
      <option v-for="collection in collections ?? []" :key="collection.id" :value="collection.id">
        {{ collection.name }}
      </option>
    </select>
  </div>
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
