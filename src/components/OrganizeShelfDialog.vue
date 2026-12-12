<script setup lang="ts">
import { organizeShelf } from '@/api/shelvesApi'
import { useSubmission } from '@/composables/useSubmission'
import type { ShelfDetail } from '@/types/shelf'

import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

const props = defineProps<{ shelf: { id: number; name: string } }>()
const emit = defineEmits<{ close: []; organized: [shelf: ShelfDetail] }>()

const { isSaving, errorMessage, submit } = useSubmission(organizeShelf)

async function confirm() {
  const organized = await submit(props.shelf.id)
  if (organized) {
    emit('organized', organized)
  }
}
</script>

<template>
  <ModalDialog
    title="Organizar automaticamente"
    :subtitle="`Organizar a estante “${shelf.name}”?`"
    @close="emit('close')"
  >
    <form class="dialog-form" @submit.prevent="confirm">
      <FormStatus :message="errorMessage" />
      <p>
        Os livros são ordenados por série, volume e título, e a ordem de agora é trocada. Cada
        prateleira continua com a mesma quantidade.
      </p>
      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button primary" :disabled="isSaving">Organizar</button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
form {
  margin-top: 20px;
}
</style>
