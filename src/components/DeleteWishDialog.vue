<script setup lang="ts">
import { deleteWish } from '@/api/wishesApi'
import { useSubmission } from '@/composables/useSubmission'
import type { Wish } from '@/types/wish'

import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

const props = defineProps<{ wish: Wish }>()
const emit = defineEmits<{ close: []; deleted: [] }>()

const { isSaving, errorMessage, submit } = useSubmission(async (id: number) => {
  await deleteWish(id)
  return true
})

async function confirm() {
  if (await submit(props.wish.id)) {
    emit('deleted')
  }
}
</script>

<template>
  <ModalDialog
    title="Excluir desejo"
    :subtitle="`Excluir o desejo “${wish.title}”?`"
    @close="emit('close')"
  >
    <form class="dialog-form" @submit.prevent="confirm">
      <FormStatus :message="errorMessage" />
      <p>Ele sai da lista de vez. Esta ação não pode ser desfeita.</p>
      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button danger" :disabled="isSaving">Excluir desejo</button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
form {
  margin-top: 20px;
}
</style>
