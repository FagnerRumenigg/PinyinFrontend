<script setup lang="ts">
import type { CopyDraft } from '@/composables/copyDraft'
import type { FieldErrors } from '@/composables/useCopySubmission'

import AuthorsAndTypeFields from './fields/AuthorsAndTypeFields.vue'
// Collections are hidden for now
// import CollectionSelector from './fields/CollectionSelector.vue'
import EditionFields from './fields/EditionFields.vue'
import OwnershipFields from './fields/OwnershipFields.vue'
import SeriesFields from './fields/SeriesFields.vue'
import TitleField from './fields/TitleField.vue'

// Edition: every field in sight, organised in sections
const draft = defineModel<CopyDraft>({ required: true })
defineProps<{ errors: FieldErrors }>()
</script>

<template>
  <div class="sections">
    <section>
      <h2>Identificação</h2>
      <TitleField v-model="draft" :errors="errors" />
      <AuthorsAndTypeFields v-model="draft" :errors="errors" />
    </section>
    <section>
      <h2>Edição</h2>
      <EditionFields v-model="draft" :errors="errors" />
    </section>
    <section>
      <h2>Série e volume</h2>
      <SeriesFields v-model="draft" :errors="errors" />
    </section>
    <section>
      <h2>Meu exemplar</h2>
      <!-- Collections are hidden for now
      <CollectionSelector v-model="draft.collectionIds" :error="errors.collectionIds" />
      -->
      <OwnershipFields v-model="draft" :errors="errors" />
    </section>
  </div>
</template>

<style scoped>
.sections,
section {
  display: grid;
  gap: 16px;
}

.sections {
  gap: 28px;
}

h2 {
  border-bottom: 1px solid var(--color-line);
  font-size: var(--text-large);
}
</style>
