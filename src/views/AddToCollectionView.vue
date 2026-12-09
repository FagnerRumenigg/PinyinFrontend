<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { useRoute } from 'vue-router'

import { addToCollection } from '@/api/collectionsApi'
import CopySelection from '@/components/CopySelection.vue'
import { copyCountLabel } from '@/composables/collectionLabels'
import type { CopyListItem } from '@/types/copy'

const id = Number(useRoute().params.id)
const selection = useTemplateRef('selection')

const onlyOutside = ref(false)
const filter = computed(() => (onlyOutside.value ? { excludedCollectionId: id } : {}))

const taken = {
  label: 'Já está na coleção',
  has: (copy: CopyListItem) => copy.collections.some((collection) => collection.id === id),
}

function doneMessage(count: number, name: string): string {
  const added = count === 1 ? 'adicionado' : 'adicionados'
  return `${copyCountLabel(count)} ${added} à coleção “${name}”.`
}

async function applyFilter() {
  // The new filter reaches the component in the next render
  await nextTick()
  selection.value?.reload()
}
</script>

<template>
  <CopySelection
    ref="selection"
    :collection-id="id"
    title="Adicionar exemplares"
    :subtitle="(name: string) => `Selecione livros do seu acervo para a coleção ${name}.`"
    search-label="Pesquisar por título, autor ou ISBN"
    :filter="filter"
    :taken="taken"
    note="Os exemplares continuam nas outras coleções e nas suas estantes."
    :action-label="(count: number) => (count ? `Adicionar ${copyCountLabel(count)}` : 'Adicionar')"
    :send="(copyIds: number[]) => addToCollection(id, copyIds)"
    :done-message="doneMessage"
  >
    <template #filters>
      <div class="field">
        <label for="copy-filter" class="visually-hidden">Quais exemplares mostrar</label>
        <select id="copy-filter" v-model="onlyOutside" @change="applyFilter">
          <option :value="false">Todos os exemplares</option>
          <option :value="true">Fora desta coleção</option>
        </select>
      </div>
    </template>
  </CopySelection>
</template>
