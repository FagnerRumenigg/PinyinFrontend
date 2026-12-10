<script setup lang="ts">
import { reactive } from 'vue'

import { returnCopy } from '@/api/loansApi'
import { formatDate, today } from '@/composables/copyDetails'
import { useSubmission } from '@/composables/useSubmission'
import type { CopySummary } from '@/types/copy'
import type { Loan, ReturnRequest } from '@/types/loan'

import DialogWork from './DialogWork.vue'
import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

const props = defineProps<{
  copy: Pick<CopySummary, 'id' | 'coverId' | 'title' | 'authors' | 'fallbackCoverColor'>
  loan: Loan
}>()
const emit = defineEmits<{ close: []; returned: [] }>()

const maximumDate = today()
const form = reactive({ returnedOn: maximumDate, note: '' })

const { isSaving, errorMessage, fieldErrors, submit } = useSubmission((request: ReturnRequest) =>
  returnCopy(props.copy.id, request),
)

async function confirm() {
  const loan = await submit({ returnedOn: form.returnedOn, note: form.note.trim() || null })
  if (loan) {
    emit('returned')
  }
}
</script>

<template>
  <ModalDialog
    title="Registrar devolução"
    subtitle="Confirme o retorno deste exemplar."
    @close="emit('close')"
  >
    <DialogWork :copy="copy">
      <p>Emprestado para {{ loan.recipient }} em {{ formatDate(loan.lentOn) }}</p>
    </DialogWork>

    <form class="dialog-form" novalidate @submit.prevent="confirm">
      <FormStatus :message="errorMessage" />

      <div class="field">
        <label for="returned-on">Data da devolução</label>
        <input
          id="returned-on"
          v-model="form.returnedOn"
          type="date"
          :min="loan.lentOn"
          :max="maximumDate"
          :aria-invalid="!!fieldErrors.returnedOn"
          aria-describedby="returned-on-hint"
        />
        <p v-if="fieldErrors.returnedOn" id="returned-on-hint" class="error">
          {{ fieldErrors.returnedOn }}
        </p>
        <p v-else id="returned-on-hint" class="hint">
          Você pode alterar para a data em que o livro voltou.
        </p>
      </div>

      <div class="field">
        <label for="return-note">Observação da devolução (opcional)</label>
        <textarea
          id="return-note"
          v-model="form.note"
          rows="2"
          placeholder="Como o exemplar voltou? Algum detalhe para registrar?"
        />
      </div>

      <p class="hint">O empréstimo será encerrado e o exemplar ficará disponível novamente.</p>

      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button primary" :disabled="isSaving">
          Confirmar devolução
        </button>
      </div>
    </form>
  </ModalDialog>
</template>
