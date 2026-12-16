<script setup lang="ts">
import { suggestValues } from '@/api/suggestionsApi'
import type { CopyDraft } from '@/composables/copyDraft'
import type { FieldErrors } from '@/composables/useCopySubmission'
import type { SuggestionField } from '@/types/suggestion'

import SuggestionInput from './SuggestionInput.vue'

const SUGGESTED = [
  { name: 'publisher', label: 'Editora', field: 'PUBLISHER' },
  { name: 'language', label: 'Idioma', field: 'LANGUAGE' },
  { name: 'format', label: 'Formato', field: 'FORMAT' },
] as const

function finder(field: SuggestionField) {
  return (query: string) => suggestValues(field, query)
}

const draft = defineModel<CopyDraft>({ required: true })
// An ISBN is of a single volume, so the registration of a series leaves it out
defineProps<{ errors: FieldErrors; withoutIsbn?: boolean }>()
</script>

<template>
  <div class="field-grid">
    <div v-for="field in SUGGESTED" :key="field.name" class="field">
      <label :for="field.name">{{ field.label }}</label>
      <SuggestionInput
        :id="field.name"
        v-model="draft[field.name]"
        :find="finder(field.field)"
        :aria-invalid="!!errors[field.name]"
      />
      <p v-if="errors[field.name]" class="error">{{ errors[field.name] }}</p>
    </div>

    <div v-if="!withoutIsbn" class="field">
      <label for="isbn">ISBN</label>
      <input id="isbn" v-model="draft.isbn" :aria-invalid="!!errors.isbn" />
      <p v-if="errors.isbn" class="error">{{ errors.isbn }}</p>
    </div>
  </div>
</template>
