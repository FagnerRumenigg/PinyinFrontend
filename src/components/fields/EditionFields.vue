<script setup lang="ts">
import { suggestValues } from '@/api/suggestionsApi'
import type { CopyDraft } from '@/composables/copyDraft'
import type { FieldErrors } from '@/composables/useCopySubmission'

import SuggestionInput from './SuggestionInput.vue'

const draft = defineModel<CopyDraft>({ required: true })
// The ISBN and the pages are of a single volume, so the registration of a series leaves them out
defineProps<{ errors: FieldErrors; withoutVolumeData?: boolean }>()

const findPublishers = (query: string) => suggestValues('PUBLISHER', query)
</script>

<template>
  <div class="field-grid">
    <!-- With the ISBN and the pages beside it, the publisher has a line of its own -->
    <div class="field" :class="{ wide: !withoutVolumeData }">
      <label for="publisher">Editora</label>
      <SuggestionInput
        id="publisher"
        v-model="draft.publisher"
        :find="findPublishers"
        :aria-invalid="!!errors.publisher"
      />
      <p v-if="errors.publisher" class="error">{{ errors.publisher }}</p>
    </div>

    <template v-if="!withoutVolumeData">
      <div class="field">
        <label for="isbn">ISBN</label>
        <input id="isbn" v-model="draft.isbn" :aria-invalid="!!errors.isbn" />
        <p v-if="errors.isbn" class="error">{{ errors.isbn }}</p>
      </div>

      <div class="field">
        <label for="pages">Páginas</label>
        <input
          id="pages"
          v-model="draft.pages"
          inputmode="numeric"
          :aria-invalid="!!errors.pages"
        />
        <p v-if="errors.pages" class="error">{{ errors.pages }}</p>
      </div>
    </template>
  </div>
</template>
