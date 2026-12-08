<script setup lang="ts">
import type { CopyDraft, VolumeKind } from '@/composables/copyDraft'
import type { FieldErrors } from '@/composables/useCopySubmission'
import { useSeriesAutofill } from '@/composables/useSeriesAutofill'

const VOLUME_KINDS: { value: VolumeKind; label: string }[] = [
  { value: 'unknown', label: 'Não informado' },
  { value: 'single', label: 'Único' },
  { value: 'numbered', label: 'Numerado' },
]

const draft = defineModel<CopyDraft>({ required: true })
defineProps<{ errors: FieldErrors }>()
const emit = defineEmits<{ filled: [] }>()

const { suggestions, notice, suggest, applyChosen } = useSeriesAutofill(() => draft.value)

async function chooseSeries() {
  if (await applyChosen()) {
    emit('filled')
  }
}
</script>

<template>
  <div class="field-grid">
    <div class="field wide">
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
        <option v-for="series in suggestions" :key="series.name" :value="series.name" />
      </datalist>
      <p v-if="errors.series" class="error">{{ errors.series }}</p>
      <p v-else-if="notice" class="hint" role="status">{{ notice }}</p>
    </div>

    <div class="volume-row wide">
      <fieldset class="volume">
        <legend>Volume</legend>
        <label v-for="kind in VOLUME_KINDS" :key="kind.value">
          <input v-model="draft.volumeKind" type="radio" name="volumeKind" :value="kind.value" />
          {{ kind.label }}
        </label>
      </fieldset>

      <div v-if="draft.volumeKind === 'numbered'" class="field">
        <label for="volumeNumber">Número</label>
        <input
          id="volumeNumber"
          v-model="draft.volumeNumber"
          inputmode="numeric"
          :aria-invalid="!!errors.volume"
        />
      </div>
    </div>

    <p v-if="errors.volume" class="error wide">{{ errors.volume }}</p>
  </div>
</template>

<style scoped>
.volume-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 18px;
}

.volume {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
  border: 0;
}

legend {
  margin-bottom: 6px;
  font-weight: 700;
}

.volume label {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border: 1px solid var(--color-text-muted);
  border-radius: 999px;
  cursor: pointer;
}

.volume label:has(:checked) {
  border-color: var(--color-emphasis);
  background: var(--color-selected);
  color: var(--color-selected-text);
}

.volume input {
  accent-color: var(--color-emphasis);
}
</style>
