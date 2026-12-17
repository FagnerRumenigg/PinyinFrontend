<script setup lang="ts">
import type { CopyDraft } from '@/composables/copyDraft'
import { findNewAuthors } from '@/composables/findNewAuthors'
import type { FieldErrors } from '@/composables/useCopySubmission'

import AuthorChips from './AuthorChips.vue'

const draft = defineModel<CopyDraft>({ required: true })
defineProps<{ errors: FieldErrors }>()
</script>

<template>
  <div class="field-grid">
    <div class="field">
      <label for="authors">Autor(es)</label>
      <AuthorChips
        id="authors"
        v-model="draft.authors"
        :find="(query: string) => findNewAuthors(draft.authors, query)"
        :invalid="!!errors.authors"
      />
      <p v-if="errors.authors" class="error">{{ errors.authors }}</p>
      <p v-else class="hint">Digite o nome e aperte Enter para acrescentar outro autor.</p>
    </div>

    <div class="field">
      <label for="type">Tipo</label>
      <select id="type" v-model="draft.type">
        <option value="">Não informado</option>
        <option value="BOOK">Livro</option>
        <option value="COMIC">HQ</option>
        <option value="MANGA">Mangá</option>
      </select>
      <p v-if="errors.type" class="error">{{ errors.type }}</p>
    </div>
  </div>
</template>
