<script setup lang="ts">
import type { CopyDraft } from '@/composables/copyDraft'
import type { FieldErrors } from '@/composables/useCopySubmission'

const FIELDS = [
  { name: 'publisher', label: 'Editora' },
  { name: 'language', label: 'Idioma' },
  { name: 'format', label: 'Formato' },
  { name: 'isbn', label: 'ISBN' },
] as const

const draft = defineModel<CopyDraft>({ required: true })
defineProps<{ errors: FieldErrors }>()
</script>

<template>
  <div class="field-grid">
    <div v-for="field in FIELDS" :key="field.name" class="field">
      <label :for="field.name">{{ field.label }}</label>
      <input :id="field.name" v-model="draft[field.name]" :aria-invalid="!!errors[field.name]" />
      <p v-if="errors[field.name]" class="error">{{ errors[field.name] }}</p>
    </div>
  </div>
</template>
