<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import BackLink from '@/components/BackLink.vue'
import CopySelector from '@/components/CopySelector.vue'
import DeleteCopiesDialog from '@/components/DeleteCopiesDialog.vue'
import SelectionBar from '@/components/SelectionBar.vue'
import { copyCountLabel } from '@/composables/collectionLabels'
import { useEscapeKey } from '@/composables/useEscapeKey'
import { useNotice } from '@/composables/useNotice'
import { useTypedTerm } from '@/composables/useTypedTerm'

const router = useRouter()
const { notify } = useNotice()

const searched = ref('')
const { term, searchAfterPause } = useTypedTerm((typed) => {
  searched.value = typed.trim()
})
const selected = ref<number[]>([])
const isConfirming = ref(false)
const actionLabel = computed(() =>
  selected.value.length ? `Excluir ${copyCountLabel(selected.value.length)}` : 'Excluir',
)

const back = { name: 'library' }

async function leaveAfterDeletion() {
  const count = selected.value.length
  isConfirming.value = false
  await router.push(back)
  notify(count === 1 ? '1 exemplar excluído.' : `${count} exemplares excluídos.`)
}

useEscapeKey(() => router.push(back))
</script>

<template>
  <BackLink :to="back" label="Voltar" />

  <form @submit.prevent="isConfirming = true">
    <h1>Excluir vários</h1>
    <p class="subtitle">Marque um a um, uma série inteira ou tudo de um autor.</p>

    <SelectionBar
      v-model="selected"
      :action-label="actionLabel"
      :is-blocked="false"
      :back="back"
      :error-message="null"
      is-destructive
    />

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

    <CopySelector
      v-model="selected"
      :query="searched"
      :filter="{}"
      empty-message="Nenhum exemplar encontrado."
    />
  </form>

  <DeleteCopiesDialog
    v-if="isConfirming"
    :copy-ids="selected"
    @close="isConfirming = false"
    @deleted="leaveAfterDeletion"
  />
</template>

<style scoped>
.search {
  margin-top: 20px;
}
</style>
