<script setup lang="ts">
import { suggestValues } from '@/api/suggestionsApi'
import { CONDITION_LABELS } from '@/composables/copyDetails'
import type { CopyDraft } from '@/composables/copyDraft'
import type { FieldErrors } from '@/composables/useCopySubmission'
import { COPY_CONDITIONS } from '@/types/copy'

import SuggestionInput from './SuggestionInput.vue'

const draft = defineModel<CopyDraft>({ required: true })
defineProps<{ errors: FieldErrors }>()

const today = new Date().toLocaleDateString('en-CA')
const findLocations = (query: string) => suggestValues('LOCATION', query)
</script>

<template>
  <div class="field-grid">
    <div class="field">
      <label for="acquiredOn">Data de aquisição</label>
      <input
        id="acquiredOn"
        v-model="draft.acquiredOn"
        type="date"
        :max="today"
        :aria-invalid="!!errors.acquiredOn"
      />
      <p v-if="errors.acquiredOn" class="error">{{ errors.acquiredOn }}</p>
    </div>

    <div class="field">
      <label for="condition">Estado</label>
      <select id="condition" v-model="draft.condition" :aria-invalid="!!errors.condition">
        <option value="">Não informado</option>
        <option v-for="condition in COPY_CONDITIONS" :key="condition" :value="condition">
          {{ CONDITION_LABELS[condition] }}
        </option>
      </select>
      <p v-if="errors.condition" class="error">{{ errors.condition }}</p>
    </div>

    <div class="field">
      <label for="location">Localização</label>
      <SuggestionInput
        id="location"
        v-model="draft.location"
        :find="findLocations"
        placeholder="Se a estante não disser"
        :aria-invalid="!!errors.location"
      />
      <p v-if="errors.location" class="error">{{ errors.location }}</p>
    </div>

    <div class="field">
      <label for="price">Preço pago</label>
      <input
        id="price"
        v-model="draft.price"
        inputmode="decimal"
        placeholder="39,90"
        :aria-invalid="!!errors.price"
      />
      <p v-if="errors.price" class="error">{{ errors.price }}</p>
    </div>

    <div class="field wide">
      <label for="notes">Observações</label>
      <textarea id="notes" v-model="draft.notes" rows="3" :aria-invalid="!!errors.notes" />
      <p v-if="errors.notes" class="error">{{ errors.notes }}</p>
    </div>
  </div>
</template>
