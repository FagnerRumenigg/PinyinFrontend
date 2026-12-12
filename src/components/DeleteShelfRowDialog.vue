<script setup lang="ts">
import { removeShelfRow } from '@/api/shelvesApi'
import { copyCountLabel } from '@/composables/collectionLabels'
import { useSubmission } from '@/composables/useSubmission'

import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

const props = defineProps<{
  shelfId: number
  row: { id: number; label: string; copyCount: number }
}>()
const emit = defineEmits<{ close: []; deleted: [] }>()

const { isSaving, errorMessage, fieldErrors, submit } = useSubmission(async (rowId: number) => {
  await removeShelfRow(props.shelfId, rowId)
  return true
})

async function confirm() {
  if (await submit(props.row.id)) {
    emit('deleted')
  }
}
</script>

<template>
  <ModalDialog
    title="Remover prateleira"
    :subtitle="`Remover a ${row.label.toLowerCase()}?`"
    @close="emit('close')"
  >
    <form class="dialog-form" @submit.prevent="confirm">
      <FormStatus :message="errorMessage ?? fieldErrors.rows ?? null" />
      <p v-if="row.copyCount">
        {{ copyCountLabel(row.copyCount) }} ficam sem estante e continuam no seu acervo.
      </p>
      <p v-else>A prateleira está vazia.</p>
      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button danger" :disabled="isSaving">Remover prateleira</button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
form {
  margin-top: 20px;
}
</style>
