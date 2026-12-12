<script setup lang="ts">
import { deleteShelf } from '@/api/shelvesApi'
import { useSubmission } from '@/composables/useSubmission'

import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

const props = defineProps<{ shelf: { id: number; name: string } }>()
const emit = defineEmits<{ close: []; deleted: [] }>()

const { isSaving, errorMessage, submit } = useSubmission(async (id: number) => {
  await deleteShelf(id)
  return true
})

async function confirm() {
  if (await submit(props.shelf.id)) {
    emit('deleted')
  }
}
</script>

<template>
  <ModalDialog
    title="Excluir estante"
    :subtitle="`Excluir a estante “${shelf.name}”?`"
    @close="emit('close')"
  >
    <form class="dialog-form" @submit.prevent="confirm">
      <FormStatus :message="errorMessage" />
      <p>Os livros ficam sem estante e continuam no seu acervo.</p>
      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button danger" :disabled="isSaving">Excluir estante</button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
form {
  margin-top: 20px;
}
</style>
