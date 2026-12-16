<script setup lang="ts">
import type { CopyDraft } from '@/composables/copyDraft'
import type { FieldErrors } from '@/composables/useCopySubmission'
import { useSeriesAutofill } from '@/composables/useSeriesAutofill'

const draft = defineModel<CopyDraft>({ required: true })
defineProps<{ errors: FieldErrors; hint?: string }>()
const emit = defineEmits<{ filled: [] }>()

const { options, notice, suggest, applyChosen } = useSeriesAutofill(() => draft.value)

async function chooseSeries() {
  if (await applyChosen()) {
    emit('filled')
  }
}
</script>

<template>
  <div class="field">
    <label for="series">Série</label>
    <input
      id="series"
      v-model="draft.series"
      list="series-options"
      autocomplete="off"
      :aria-invalid="!!errors.series"
      @focus="suggest"
      @input="suggest"
      @change="chooseSeries"
    />
    <datalist id="series-options">
      <option v-for="series in options" :key="series.name" :value="series.name" />
    </datalist>
    <p v-if="errors.series" class="error">{{ errors.series }}</p>
    <p v-else-if="notice" class="hint" role="status">{{ notice }}</p>
    <p v-else-if="hint" class="hint">{{ hint }}</p>
  </div>
</template>
