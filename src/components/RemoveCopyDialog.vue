<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, useTemplateRef } from 'vue'

import { removeCopy } from '@/api/removalsApi'
import { REASON_LABELS, REASONS } from '@/composables/removalLabels'
import { useSubmission } from '@/composables/useSubmission'
import type { Copy } from '@/types/copy'
import type { RemovalReason, RemovalRequest } from '@/types/removal'

import BookCover from './BookCover.vue'
import FormStatus from './FormStatus.vue'

const props = defineProps<{ copy: Copy }>()
const emit = defineEmits<{ close: []; removed: [] }>()

/** Local date in the format of the field, "2026-11-17" */
const today = new Date().toLocaleDateString('sv')
const form = reactive({ reason: '' as RemovalReason | '', removedOn: today, note: '' })

const { isSaving, errorMessage, fieldErrors, submit } = useSubmission((removal: RemovalRequest) =>
  removeCopy(props.copy.id, removal),
)

async function confirm() {
  const removal = await submit({
    removedOn: form.removedOn,
    reason: form.reason || null,
    note: form.note.trim() || null,
    loanOutcome: null,
  })
  if (removal) {
    emit('removed')
  }
}

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
let opener: HTMLElement | null = null

onMounted(() => {
  opener = document.activeElement as HTMLElement | null
  // The test environment has no modal dialogs
  if (dialog.value?.showModal) {
    dialog.value.showModal()
  } else {
    dialog.value?.setAttribute('open', '')
  }
})
// Closing gives the focus back to where it was
onBeforeUnmount(() => opener?.focus())
</script>

<template>
  <!-- Escape closes only the dialog, not the screen behind it -->
  <dialog
    ref="dialog"
    aria-labelledby="remove-title"
    @keydown.esc.prevent.stop="emit('close')"
    @cancel.prevent="emit('close')"
  >
    <header>
      <div>
        <h2 id="remove-title">Remover do acervo</h2>
        <p class="subtitle">Registre a saída deste exemplar da sua biblioteca.</p>
      </div>
      <button type="button" class="close" aria-label="Fechar" @click="emit('close')">×</button>
    </header>

    <div class="work">
      <BookCover :title="copy.title" :color="copy.fallbackCoverColor" />
      <div>
        <p class="title">{{ copy.title }}</p>
        <p v-if="copy.authors.length">{{ copy.authors.join(' · ') }}</p>
      </div>
    </div>

    <form novalidate @submit.prevent="confirm">
      <FormStatus :message="errorMessage" />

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
          :max="today"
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

      <div class="actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button danger" :disabled="isSaving">Remover do acervo</button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
dialog {
  width: min(640px, 92vw);
  max-height: 92vh;
  margin: auto;
  padding: 28px;
  border: 1px solid var(--color-accent);
  border-radius: 14px;
  background: var(--color-surface);
  color: var(--color-text);
  overflow-wrap: anywhere;
}

dialog::backdrop {
  background: rgb(0 0 0 / 55%);
}

header,
.work,
.actions {
  display: flex;
  gap: 18px;
}

header {
  justify-content: space-between;
  align-items: flex-start;
}

.close {
  border: 0;
  background: transparent;
  font-size: 2rem;
  line-height: 1;
  cursor: pointer;
}

.work {
  --cover-width: 90px;

  align-items: center;
  margin: 18px 0;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--color-accent);
}

.title {
  font-size: 1.4rem;
  font-weight: 700;
}

form {
  display: grid;
  gap: 16px;
}

.actions {
  flex-wrap: wrap;
  justify-content: flex-end;
}
</style>
