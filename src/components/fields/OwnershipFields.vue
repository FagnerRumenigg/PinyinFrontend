<script setup lang="ts">
import { suggestValues } from '@/api/suggestionsApi'
import type { CopyDraft } from '@/composables/copyDraft'
import type { FieldErrors } from '@/composables/useCopySubmission'

import SuggestionInput from './SuggestionInput.vue'

const draft = defineModel<CopyDraft>({ required: true })
defineProps<{ errors: FieldErrors }>()

const today = new Date().toLocaleDateString('en-CA')
const findPurchasePlaces = (query: string) => suggestValues('PURCHASE_PLACE', query)
</script>

<template>
  <div class="ownership">
    <fieldset>
      <legend>Dados da compra</legend>
      <div class="field-grid">
        <div class="field">
          <label for="acquiredOn">Data</label>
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
          <label for="purchasePlace">Local</label>
          <SuggestionInput
            id="purchasePlace"
            v-model="draft.purchasePlace"
            :find="findPurchasePlaces"
            placeholder="Onde você comprou"
            :aria-invalid="!!errors.purchasePlace"
          />
          <p v-if="errors.purchasePlace" class="error">{{ errors.purchasePlace }}</p>
        </div>

        <div class="field">
          <label for="price">Preço</label>
          <input
            id="price"
            v-model="draft.price"
            inputmode="decimal"
            placeholder="39,90"
            :aria-invalid="!!errors.price"
          />
          <p v-if="errors.price" class="error">{{ errors.price }}</p>
        </div>
      </div>
    </fieldset>

    <div class="field">
      <label for="notes">Observações</label>
      <textarea id="notes" v-model="draft.notes" rows="3" :aria-invalid="!!errors.notes" />
      <p v-if="errors.notes" class="error">{{ errors.notes }}</p>
    </div>
  </div>
</template>

<style scoped>
.ownership {
  display: grid;
  gap: 18px;
}

fieldset {
  min-width: 0;
  padding: 0;
  border: 0;
}

legend {
  margin-bottom: 10px;
  padding: 0;
  font-weight: 700;
}
</style>
