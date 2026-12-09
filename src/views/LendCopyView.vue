<script setup lang="ts">
import { reactive } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { lendCopy } from '@/api/loansApi'
import BookCover from '@/components/BookCover.vue'
import FormStatus from '@/components/FormStatus.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import { today } from '@/composables/copyDetails'
import { useCopy } from '@/composables/useCopy'
import { useEscapeKey } from '@/composables/useEscapeKey'
import { useNotice } from '@/composables/useNotice'
import { useRecipientSuggestions } from '@/composables/useRecipientSuggestions'
import { useSubmission } from '@/composables/useSubmission'
import type { LoanRequest } from '@/types/loan'

const route = useRoute()
const router = useRouter()
const id = Number(route.params.id)
const details = { name: 'copy', params: { id } }
const { copy, errorMessage, load } = useCopy(id)
const { notify } = useNotice()

const maximumDate = today()
const form = reactive({ recipient: '', lentOn: maximumDate, dueOn: '', note: '' })
const { options, suggest } = useRecipientSuggestions(() => form.recipient)
const {
  isSaving,
  errorMessage: saveError,
  fieldErrors,
  submit,
} = useSubmission((loan: LoanRequest) => lendCopy(id, loan))

async function confirm() {
  const loan = await submit({
    recipient: form.recipient.trim(),
    lentOn: form.lentOn,
    dueOn: form.dueOn || null,
    note: form.note.trim() || null,
  })
  if (loan) {
    await router.replace(details)
    notify(`“${copy.value?.title}” foi emprestado para ${loan.recipient}.`)
  }
}

async function open() {
  await load()
  // Only a copy that is in the collection and at home can be lent
  if (copy.value && (copy.value.removal || copy.value.loan)) {
    await router.replace(details)
  }
}

useEscapeKey(() => router.push(details))
open()
</script>

<template>
  <RouterLink :to="details" class="back">← Voltar ao exemplar</RouterLink>
  <h1>Registrar empréstimo</h1>
  <p class="subtitle">Anote com quem seu livro vai ficar.</p>

  <LoadFailure v-if="errorMessage" :message="errorMessage" @retry="open" />
  <p v-else-if="!copy" role="status">Carregando…</p>
  <div v-else class="card form-columns">
    <div class="chosen">
      <BookCover
        :title="copy.title"
        :author="copy.authors.join(', ')"
        :publisher="copy.publisher ?? undefined"
        :volume="copy.volume"
        :color="copy.fallbackCoverColor"
      />
      <h2>{{ copy.title }}</h2>
      <p v-if="copy.authors.length">{{ copy.authors.join(' · ') }}</p>
    </div>

    <form novalidate @submit.prevent="confirm">
      <FormStatus :message="saveError" />

      <div class="field-grid">
        <div class="field wide">
          <label for="recipient">Para quem? *</label>
          <input
            id="recipient"
            v-model="form.recipient"
            list="recipient-options"
            autocomplete="off"
            :aria-invalid="!!fieldErrors.recipient"
            aria-describedby="recipient-hint"
            @focus="suggest"
            @input="suggest"
          />
          <datalist id="recipient-options">
            <option v-for="name in options" :key="name" :value="name" />
          </datalist>
          <p v-if="fieldErrors.recipient" id="recipient-hint" class="error">
            {{ fieldErrors.recipient }}
          </p>
          <p v-else id="recipient-hint" class="hint">Selecione um nome ou digite um novo.</p>
        </div>

        <div class="field">
          <label for="lent-on">Data do empréstimo</label>
          <input
            id="lent-on"
            v-model="form.lentOn"
            type="date"
            :max="maximumDate"
            :aria-invalid="!!fieldErrors.lentOn"
          />
          <p v-if="fieldErrors.lentOn" class="error">{{ fieldErrors.lentOn }}</p>
        </div>

        <div class="field">
          <label for="due-on">Previsão de devolução (opcional)</label>
          <input
            id="due-on"
            v-model="form.dueOn"
            type="date"
            :min="form.lentOn"
            :aria-invalid="!!fieldErrors.dueOn"
          />
          <p v-if="fieldErrors.dueOn" class="error">{{ fieldErrors.dueOn }}</p>
        </div>

        <div class="field wide">
          <label for="loan-note">Observação (opcional)</label>
          <textarea
            id="loan-note"
            v-model="form.note"
            rows="3"
            placeholder="Algum detalhe sobre este empréstimo?"
          />
        </div>
      </div>

      <p class="hint reminder">O exemplar continua no seu acervo e será marcado como emprestado.</p>

      <div class="form-actions">
        <RouterLink :to="details" class="button cancel">Cancelar</RouterLink>
        <button type="submit" class="button primary" :disabled="isSaving">
          Registrar empréstimo
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.chosen {
  display: grid;
  justify-items: center;
  gap: 10px;
  max-width: 280px;
  text-align: center;
  overflow-wrap: anywhere;
}

.reminder {
  margin-top: 18px;
}
</style>
