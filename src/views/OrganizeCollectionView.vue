<script setup lang="ts">
import { useRoute } from 'vue-router'

import { removeFromCollection } from '@/api/collectionsApi'
import CopySelection from '@/components/CopySelection.vue'
import { copyCountLabel } from '@/composables/collectionLabels'

const id = Number(useRoute().params.id)
const filter = { collectionId: id }

function actionLabel(count: number): string {
  return count ? `Retirar ${copyCountLabel(count)} da coleção` : 'Retirar da coleção'
}

function doneMessage(count: number, name: string): string {
  const removed = count === 1 ? 'saiu' : 'saíram'
  return `${copyCountLabel(count)} ${removed} da coleção “${name}”.`
}
</script>

<template>
  <CopySelection
    :collection-id="id"
    title="Organizar exemplares"
    :subtitle="
      (name: string) =>
        `Coleção: ${name}. Selecione os exemplares que deseja retirar desta coleção.`
    "
    search-label="Pesquisar nesta coleção"
    :filter="filter"
    note="Retirar da coleção não remove o exemplar do acervo nem das outras coleções."
    :action-label="actionLabel"
    :send="(copyIds: number[]) => removeFromCollection(id, copyIds)"
    :done-message="doneMessage"
  />
</template>
