<script setup lang="ts">
import { reactive } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { lendCopy, suggestRecipients } from '@/api/loansApi'
import BackLink from '@/components/BackLink.vue'
import CopyCover from '@/components/CopyCover.vue'
import EditionTag from '@/components/EditionTag.vue'
import FormStatus from '@/components/FormStatus.vue'
import SuggestionInput from '@/components/fields/SuggestionInput.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import { rememberMoment } from '@/composables/copyMoments'
import { today } from '@/composables/copyDetails'
import { useCopy } from '@/composables/useCopy'
import { useEscapeKey } from '@/composables/useEscapeKey'
import { useNotice } from '@/composables/useNotice'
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
    rememberMoment(id, 'lent')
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
  <BackLink :to="details" label="Voltar ao exemplar" />
  <h1>Registrar empréstimo</h1>
  <p class="subtitle">Anote com quem seu livro vai ficar.</p>

  <LoadFailure v-if="errorMessage" :message="errorMessage" @retry="open" />
  <p v-else-if="!copy" role="status">Carregando…</p>
  <div v-else class="card form-columns">
    <div class="chosen">
      <CopyCover
        :copy="copy"
        :author="copy.authors.join(', ')"
        :publisher="copy.publisher ?? undefined"
        :volume="copy.volume"
      />
      <h2>{{ copy.title }}</h2>
      <EditionTag :name="copy.editionName" />
      <p v-if="copy.authors.length">{{ copy.authors.join(' · ') }}</p>
    </div>

    <form novalidate @submit.prevent="confirm">
      <FormStatus :message="saveError" />

      <div class="field-grid">
        <div class="field wide">
          <label for="recipient">Para quem? *</label>
          <SuggestionInput
            id="recipient"
            v-model="form.recipient"
            :find="suggestRecipients"
            :aria-invalid="!!fieldErrors.recipient"
            aria-describedby="recipient-hint"
          />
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
