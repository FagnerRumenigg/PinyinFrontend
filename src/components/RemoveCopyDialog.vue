<script setup lang="ts">
import { reactive } from 'vue'

import { removeCopy } from '@/api/removalsApi'
import { today } from '@/composables/copyDetails'
import { OUTCOME_LABELS, OUTCOMES } from '@/composables/loanLabels'
import { REASON_LABELS, REASONS } from '@/composables/removalLabels'
import { useSubmission } from '@/composables/useSubmission'
import type { Copy } from '@/types/copy'
import type { LoanOutcome } from '@/types/loan'
import type { RemovalReason, RemovalRequest } from '@/types/removal'

import DialogWork from './DialogWork.vue'
import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

const props = defineProps<{ copy: Copy }>()
const emit = defineEmits<{ close: []; removed: [] }>()

const maximumDate = today()
const form = reactive({
  reason: '' as RemovalReason | '',
  removedOn: maximumDate,
  note: '',
  loanOutcome: null as LoanOutcome | null,
})

const { isSaving, errorMessage, fieldErrors, submit } = useSubmission((removal: RemovalRequest) =>
  removeCopy(props.copy.id, removal),
)

async function confirm() {
  const removal = await submit({
    removedOn: form.removedOn,
    reason: form.reason || null,
    note: form.note.trim() || null,
    loanOutcome: form.loanOutcome,
  })
  if (removal) {
    emit('removed')
  }
}
</script>

<template>
  <ModalDialog
    title="Remover do acervo"
    subtitle="Registre a saída deste exemplar da sua biblioteca."
    @close="emit('close')"
  >
    <DialogWork :copy="copy" />

    <form class="dialog-form" novalidate @submit.prevent="confirm">
      <FormStatus :message="errorMessage" />

      <fieldset v-if="copy.loan" class="plain outcome">
        <legend>Está emprestado para {{ copy.loan.recipient }}. O que aconteceu?</legend>
        <label v-for="outcome in OUTCOMES" :key="outcome">
          <input v-model="form.loanOutcome" type="radio" name="loanOutcome" :value="outcome" />
          {{ OUTCOME_LABELS[outcome] }}
        </label>
        <p v-if="fieldErrors.loanOutcome" class="error">{{ fieldErrors.loanOutcome }}</p>
      </fieldset>

      <div class="field">
        <label for="reason">O que aconteceu com este exemplar? (opcional)</label>
        <select id="reason" v-model="form.reason">
          <option value="">Não informar</option>
          <option v-for="reason in REASONS" :key="reason" :value="reason">
            {{ REASON_LABELS[reason] }}
          </option>
        </select>
      </div>

      <div class="field">
        <label for="removed-on">Data da saída</label>
        <input
          id="removed-on"
          v-model="form.removedOn"
          type="date"
          :max="maximumDate"
          :aria-invalid="!!fieldErrors.removedOn"
          aria-describedby="removed-on-error"
        />
        <p v-if="fieldErrors.removedOn" id="removed-on-error" class="error">
          {{ fieldErrors.removedOn }}
        </p>
      </div>

      <div class="field">
        <label for="removal-note">Observação (opcional)</label>
        <textarea id="removal-note" v-model="form.note" rows="2" />
      </div>

      <p class="hint">
        O histórico é preservado. Você pode restaurar este exemplar pelo Histórico do acervo.
      </p>

      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button danger" :disabled="isSaving">Remover do acervo</button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
.outcome {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 22px;
}

.outcome legend {
  margin-bottom: 6px;
  font-weight: 700;
}

.outcome label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}
</style>
