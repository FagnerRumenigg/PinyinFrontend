<script setup lang="ts">
import { useTemplateRef } from 'vue'

import type { CopyDraft } from '@/composables/copyDraft'
import type { FieldErrors } from '@/composables/useCopySubmission'

const draft = defineModel<CopyDraft>({ required: true })
defineProps<{ errors: FieldErrors; hint?: string }>()

const input = useTemplateRef<HTMLInputElement>('input')

defineExpose({ focus: () => input.value?.focus() })
</script>

<template>
  <div class="field">
    <label for="title">Título <span aria-hidden="true">*</span></label>
    <input
      id="title"
      ref="input"
      v-model="draft.title"
      placeholder="Qual livro você quer adicionar?"
      required
      :aria-invalid="!!errors.title"
    />
    <p v-if="errors.title" class="error">{{ errors.title }}</p>
    <p v-else-if="hint" class="hint">{{ hint }}</p>
  </div>
</template>
