<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue'

import type { CopyDraft } from '@/composables/copyDraft'
import type { FieldErrors } from '@/composables/useCopySubmission'

import AuthorsAndTypeFields from './fields/AuthorsAndTypeFields.vue'
// Collections are hidden for now
// import CollectionSelector from './fields/CollectionSelector.vue'
import EditionFields from './fields/EditionFields.vue'
import MoreFields from './fields/MoreFields.vue'
import OwnershipFields from './fields/OwnershipFields.vue'
import SeriesFields from './fields/SeriesFields.vue'
import TitleField from './fields/TitleField.vue'

// Registration: title, series and volume are in sight, the rest is collapsed
const draft = defineModel<CopyDraft>({ required: true })
const props = defineProps<{ errors: FieldErrors }>()

const titleField = useTemplateRef('titleField')
// Starts open when a field inside it already comes filled
const isDetailsOpen = ref(draft.value.isbn !== '')

// Shown outside the collapsed section
const ALWAYS_VISIBLE = ['title', 'series', 'volume', 'collectionIds']

// An error inside the collapsed section must be visible
watch(
  () => props.errors,
  (errors) => {
    if (Object.keys(errors).some((field) => !ALWAYS_VISIBLE.includes(field))) {
      isDetailsOpen.value = true
    }
  },
)

defineExpose({ focusTitle: () => titleField.value?.focus() })
</script>

<template>
  <div class="fields">
    <TitleField
      ref="titleField"
      v-model="draft"
      :errors="errors"
      hint="Este é o único campo obrigatório."
    />

    <!-- What was filled by the series must be in sight -->
    <SeriesFields v-model="draft" :errors="errors" @filled="isDetailsOpen = true" />

    <MoreFields
      v-model:open="isDetailsOpen"
      title="Mais informações"
      hint="Autor, editora e outros detalhes opcionais"
    >
      <AuthorsAndTypeFields v-model="draft" :errors="errors" />
      <EditionFields v-model="draft" :errors="errors" />
      <OwnershipFields v-model="draft" :errors="errors" />
    </MoreFields>

    <!-- Collections are hidden for now
    <CollectionSelector v-model="draft.collectionIds" :error="errors.collectionIds" />
    -->
  </div>
</template>

<style scoped>
.fields {
  display: grid;
  gap: 24px;
}
</style>
