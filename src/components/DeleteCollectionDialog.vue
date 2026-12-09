<script setup lang="ts">
import { deleteCollection } from '@/api/collectionsApi'
import { useSubmission } from '@/composables/useSubmission'
import type { Collection } from '@/types/collection'

import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

const props = defineProps<{ collection: Collection }>()
const emit = defineEmits<{ close: []; deleted: [] }>()

const { isSaving, errorMessage, submit } = useSubmission(async (id: number) => {
  await deleteCollection(id)
  return true
})

async function confirm() {
  if (await submit(props.collection.id)) {
    emit('deleted')
  }
}
</script>

<template>
  <ModalDialog
    title="Excluir coleção"
    :subtitle="`Excluir a coleção “${collection.name}”?`"
    @close="emit('close')"
  >
    <form class="dialog-form" @submit.prevent="confirm">
      <FormStatus :message="errorMessage" />
      <p>Só a coleção é excluída. Os exemplares continuam no seu acervo.</p>
      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button danger" :disabled="isSaving">Excluir coleção</button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
form {
  margin-top: 20px;
}
</style>
