<script setup lang="ts">
import type { CopyDraft } from '@/composables/copyDraft'
import type { FieldErrors } from '@/composables/useCopySubmission'

const draft = defineModel<CopyDraft>({ required: true })
defineProps<{ errors: FieldErrors }>()

const today = new Date().toLocaleDateString('en-CA')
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

    <div class="field wide">
      <label for="notes">Observações</label>
      <textarea id="notes" v-model="draft.notes" rows="3" :aria-invalid="!!errors.notes" />
      <p v-if="errors.notes" class="error">{{ errors.notes }}</p>
    </div>
  </div>
</template>
