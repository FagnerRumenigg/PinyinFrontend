<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import { emptyDraft } from '@/composables/copyDraft'
import {
  describeRegistration,
  MAXIMUM_VOLUMES,
  parseVolumes,
} from '@/composables/seriesRegistration'
import { useNotice } from '@/composables/useNotice'
import { useSeriesSubmission } from '@/composables/useSeriesSubmission'

import AuthorsAndTypeFields from './fields/AuthorsAndTypeFields.vue'
import CollectionSelector from './fields/CollectionSelector.vue'
import EditionFields from './fields/EditionFields.vue'
import MoreFields from './fields/MoreFields.vue'
import OwnershipFields from './fields/OwnershipFields.vue'
import SeriesNameField from './fields/SeriesNameField.vue'
import TitleField from './fields/TitleField.vue'
import FormStatus from './FormStatus.vue'

const router = useRouter()
const { notify } = useNotice()
const { isSaving, errorMessage, fieldErrors, submit } = useSeriesSubmission()

const draft = ref(emptyDraft())
const volumes = ref('')
const nothingNew = ref<string | null>(null)
const isCopyDataOpen = ref(false)

// Shown inside the collapsed section
const COPY_FIELDS = ['acquiredOn', 'condition', 'location', 'price', 'notes']

const action = computed(() => {
  if (errorMessage.value) {
    return 'Tentar novamente'
  }
  const count = parseVolumes(volumes.value)
  return count && count > 1 ? `Adicionar ${count} volumes` : 'Adicionar ao acervo'
})

// An error inside the collapsed section must be visible
watch(fieldErrors, (errors) => {
  if (Object.keys(errors).some((field) => COPY_FIELDS.includes(field))) {
    isCopyDataOpen.value = true
  }
})

async function register() {
  nothingNew.value = null
  const name = draft.value.series.trim() || draft.value.title.trim()
  const result = await submit(draft.value, volumes.value)
  if (!result) {
    return
  }
  const message = describeRegistration(name, result)
  if (result.registered === 0) {
    nothingNew.value = message
    return
  }
  await router.push('/')
  notify(message)
  // The form is long, and the notice about the volumes is at the top
  document.documentElement.scrollTop = 0
}
</script>

<template>
  <form class="card" novalidate @submit.prevent="register">
    <FormStatus :message="errorMessage" />

    <fieldset class="plain" :disabled="isSaving">
      <div class="fields">
        <TitleField
          v-model="draft"
          :errors="fieldErrors"
          placeholder="Qual obra você quer cadastrar?"
        />

        <div class="field-grid">
          <SeriesNameField v-model="draft" :errors="fieldErrors" hint="Em branco, vale o título." />

          <div class="field">
            <label for="volumes">Volumes <span aria-hidden="true">*</span></label>
            <input
              id="volumes"
              v-model="volumes"
              inputmode="numeric"
              required
              :aria-invalid="!!fieldErrors.volumes"
            />
            <p v-if="fieldErrors.volumes" class="error">{{ fieldErrors.volumes }}</p>
            <p v-else class="hint">Criamos do 1 até este número, até {{ MAXIMUM_VOLUMES }}.</p>
          </div>
        </div>

        <AuthorsAndTypeFields v-model="draft" :errors="fieldErrors" />
        <EditionFields v-model="draft" :errors="fieldErrors" without-isbn />

        <MoreFields
          v-model:open="isCopyDataOpen"
          title="Dados dos exemplares"
          hint="Estado, localização, preço pago e observações. Valem para cada volume."
        >
          <OwnershipFields v-model="draft" :errors="fieldErrors" />
        </MoreFields>

        <CollectionSelector v-model="draft.collectionIds" :error="fieldErrors.collectionIds" />
      </div>

      <p v-if="nothingNew" class="nothing" role="status">{{ nothingNew }}</p>

      <div class="form-actions">
        <RouterLink to="/" class="cancel">Cancelar</RouterLink>
        <button type="submit" class="button primary">{{ action }}</button>
      </div>
    </fieldset>
  </form>
</template>

<style scoped>
.fields {
  display: grid;
  gap: 24px;
}

.nothing {
  margin-top: 20px;
  font-weight: 700;
}

.cancel {
  color: var(--color-text);
}
</style>
