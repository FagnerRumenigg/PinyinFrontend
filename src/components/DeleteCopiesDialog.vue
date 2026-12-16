<script setup lang="ts">
import { deleteCopies } from '@/api/copiesApi'
import { copyCountLabel } from '@/composables/collectionLabels'
import { useSubmission } from '@/composables/useSubmission'

import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

const props = defineProps<{ copyIds: number[] }>()
const emit = defineEmits<{ close: []; deleted: [] }>()

const { isSaving, errorMessage, submit } = useSubmission(async (copyIds: number[]) => {
  await deleteCopies(copyIds)
  return true
})

async function confirm() {
  if (await submit(props.copyIds)) {
    emit('deleted')
  }
}
</script>

<template>
  <ModalDialog
    title="Excluir de vez"
    :subtitle="`Excluir ${copyCountLabel(copyIds.length)}?`"
    @close="emit('close')"
  >
    <form class="dialog-form" @submit.prevent="confirm">
      <FormStatus :message="errorMessage" />
      <p>A capa e o histórico de empréstimos vão junto, e não dá para desfazer.</p>
      <p class="hint">
        Se você vendeu, doou ou perdeu um livro, use “Remover do acervo” nos detalhes dele: assim o
        histórico fica.
      </p>
      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button danger" :disabled="isSaving">Excluir de vez</button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
form {
  margin-top: 20px;
}
</style>
