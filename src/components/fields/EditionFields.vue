<script setup lang="ts">
import { suggestValues } from '@/api/suggestionsApi'
import type { CopyDraft } from '@/composables/copyDraft'
import type { FieldErrors } from '@/composables/useCopySubmission'

import SuggestionInput from './SuggestionInput.vue'

const draft = defineModel<CopyDraft>({ required: true })
// An ISBN is of a single volume, so the registration of a series leaves it out
defineProps<{ errors: FieldErrors; withoutIsbn?: boolean }>()

const findPublishers = (query: string) => suggestValues('PUBLISHER', query)
</script>

<template>
  <div class="field-grid">
    <div class="field">
      <label for="publisher">Editora</label>
      <SuggestionInput
        id="publisher"
        v-model="draft.publisher"
        :find="findPublishers"
        :aria-invalid="!!errors.publisher"
      />
      <p v-if="errors.publisher" class="error">{{ errors.publisher }}</p>
    </div>

    <div v-if="!withoutIsbn" class="field">
      <label for="isbn">ISBN</label>
      <input id="isbn" v-model="draft.isbn" :aria-invalid="!!errors.isbn" />
      <p v-if="errors.isbn" class="error">{{ errors.isbn }}</p>
    </div>
  </div>
</template>
