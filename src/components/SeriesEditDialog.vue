<script setup lang="ts">
import { ref } from 'vue'

import { changeRegistryEntry } from '@/api/registryApi'
import { seriesLabel } from '@/composables/copyDetails'
import { emptyDraft, joinAuthors, splitAuthors } from '@/composables/copyDraft'
import { useRename } from '@/composables/useRename'
import type { SeriesSummary } from '@/types/registry'

import AuthorsAndTypeFields from './fields/AuthorsAndTypeFields.vue'
import EditionFields from './fields/EditionFields.vue'
import EditionNameField from './fields/EditionNameField.vue'
import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

const props = defineProps<{ series: SeriesSummary }>()
const emit = defineEmits<{ close: []; saved: [name: string] }>()

// The fields of a copy that a series shares, so that they are typed the same way
const draft = ref({
  ...emptyDraft(),
  series: props.series.name,
  editionName: props.series.editionName ?? '',
  authors: joinAuthors(props.series.authors),
  type: props.series.type ?? ('' as const),
  publisher: props.series.publisher ?? '',
})

const { isMergeAsked, isSaving, errorMessage, fieldErrors, confirm } = useRename(
  () => draft.value.series,
  (merge) =>
    changeRegistryEntry('series', props.series, {
      name: draft.value.series.trim(),
      editionName: draft.value.editionName.trim() || null,
      authors: splitAuthors(draft.value.authors),
      type: draft.value.type || null,
      publisher: draft.value.publisher.trim() || null,
      merge,
    }),
)

async function save() {
  if (await confirm()) {
    emit('saved', seriesLabel(draft.value.series.trim(), draft.value.editionName.trim()))
  }
}
</script>

<template>
  <ModalDialog
    title="Editar série"
    subtitle="O que você mudar aqui vale para todos os volumes."
    @close="emit('close')"
  >
    <form class="dialog-form" novalidate @submit.prevent="save">
      <FormStatus :message="errorMessage" />
      <div class="field">
        <label for="series-name">Nome da série</label>
        <input id="series-name" v-model="draft.series" :aria-invalid="!!fieldErrors.name" />
        <p v-if="fieldErrors.name" class="error">{{ fieldErrors.name }}</p>
      </div>
      <EditionNameField v-model="draft" :errors="fieldErrors" />
      <AuthorsAndTypeFields v-model="draft" :errors="fieldErrors" />
      <EditionFields v-model="draft" :errors="fieldErrors" without-volume-data />
      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button primary" :disabled="isSaving">
          {{ isMergeAsked ? 'Juntar as duas' : 'Salvar' }}
        </button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
form {
  margin-top: 20px;
}
</style>
