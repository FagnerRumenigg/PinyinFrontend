<script setup lang="ts">
import { ref, watch } from 'vue'

import type { CopyDraft } from '@/composables/copyDraft'
import type { FieldErrors } from '@/composables/useCopySubmission'

import AuthorsAndTypeFields from './fields/AuthorsAndTypeFields.vue'
// Collections are hidden for now
// import CollectionSelector from './fields/CollectionSelector.vue'
import EditionFields from './fields/EditionFields.vue'
import OwnershipFields from './fields/OwnershipFields.vue'
import SeriesFields from './fields/SeriesFields.vue'
import TitleField from './fields/TitleField.vue'

// Review of what the catalog filled: the edition in sight, what is about the copy collapsed
const draft = defineModel<CopyDraft>({ required: true })
const props = defineProps<{ errors: FieldErrors }>()

const OWNERSHIP = ['collectionIds', 'acquiredOn', 'purchasePlace', 'price', 'notes']
const isOwnershipOpen = ref(false)

// An error inside the collapsed section must be visible
watch(
  () => props.errors,
  (errors) => {
    if (OWNERSHIP.some((field) => field in errors)) {
      isOwnershipOpen.value = true
    }
  },
)
</script>

<template>
  <div class="fields">
    <TitleField v-model="draft" :errors="errors" />
    <AuthorsAndTypeFields v-model="draft" :errors="errors" />
    <EditionFields v-model="draft" :errors="errors" />
    <SeriesFields v-model="draft" :errors="errors" />

    <details
      :open="isOwnershipOpen"
      @toggle="isOwnershipOpen = ($event.target as HTMLDetailsElement).open"
    >
      <summary>
        Informações do meu exemplar
        <small>Dados da compra e observações</small>
      </summary>
      <div class="fields inside">
        <!-- Collections are hidden for now
        <CollectionSelector v-model="draft.collectionIds" :error="errors.collectionIds" />
        -->
        <OwnershipFields v-model="draft" :errors="errors" />
      </div>
    </details>
  </div>
</template>

<style scoped>
.fields {
  display: grid;
  gap: 18px;
}

.inside {
  margin-top: 20px;
}

details {
  padding: 16px 0;
  border-top: 1px solid var(--color-line);
}

summary {
  font-size: var(--text-large);
  font-weight: 700;
  cursor: pointer;
}

summary small {
  display: block;
  color: var(--color-text-muted);
  font-size: var(--text-small);
  font-weight: 400;
}
</style>
