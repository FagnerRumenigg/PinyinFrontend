<script setup lang="ts">
import { applyCoverTones } from '@/api/coverTonesApi'
import { useSubmission } from '@/composables/useSubmission'

import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

const emit = defineEmits<{ close: []; applied: [] }>()

// Nothing is sent but the order itself; true tells that it was carried out
const { isSaving, errorMessage, submit } = useSubmission<null, true>(async () => {
  await applyCoverTones()
  return true
})

async function confirm() {
  if (await submit(null)) {
    emit('applied')
  }
}
</script>

<template>
  <ModalDialog
    title="Aplicar nos livros já cadastrados"
    subtitle="Trocar as cores dos seus livros?"
    @close="emit('close')"
  >
    <form class="dialog-form" @submit.prevent="confirm">
      <FormStatus :message="errorMessage" />
      <p>
        Cada livro e cada desejo sem imagem sorteia uma cor nova entre os tons marcados. As cores de
        agora não podem ser trazidas de volta.
      </p>
      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button primary" :disabled="isSaving">Aplicar</button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
form {
  margin-top: 20px;
}
</style>
