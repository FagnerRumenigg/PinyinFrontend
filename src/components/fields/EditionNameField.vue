<script setup lang="ts">
import { suggestValues } from '@/api/suggestionsApi'
import type { CopyDraft } from '@/composables/copyDraft'
import type { FieldErrors } from '@/composables/useCopySubmission'

import SuggestionInput from './SuggestionInput.vue'

const draft = defineModel<CopyDraft>({ required: true })
defineProps<{ errors: FieldErrors }>()

const findEditions = (query: string) => suggestValues('EDITION_NAME', query)
</script>

<template>
  <div class="field">
    <label for="editionName">Edição</label>
    <SuggestionInput
      id="editionName"
      v-model="draft.editionName"
      :find="findEditions"
      :aria-invalid="!!errors.editionName"
    />
    <p v-if="errors.editionName" class="error">{{ errors.editionName }}</p>
    <p v-else class="hint">Como Perfect Edition ou Deluxe. Em branco, é a comum.</p>
  </div>
</template>
