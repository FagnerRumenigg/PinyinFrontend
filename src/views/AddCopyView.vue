<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { createCopy } from '@/api/copiesApi'
import BookCover from '@/components/BookCover.vue'
import CopyForm from '@/components/CopyForm.vue'
import FormStatus from '@/components/FormStatus.vue'
import { initialDraft, nextDraft, splitAuthors } from '@/composables/copyDraft'
import { useCopySubmission } from '@/composables/useCopySubmission'

// Neutral color of the preview; the definitive one is drawn when the copy is saved
const PREVIEW_COLOR = '#3f3f3b'

const router = useRouter()
const form = useTemplateRef('form')
const draft = ref(initialDraft(useRoute().query))
const savedTitle = ref<string | null>(null)
const { isSaving, errorMessage, fieldErrors, submit } = useCopySubmission(createCopy)

const previewAuthor = computed(() => splitAuthors(draft.value.authors).join(', '))

// "Tentar novamente" repeats the action that failed
let isRegisteringAnother = false

function submitForm() {
  return errorMessage.value && isRegisteringAnother ? addAndStartAnother() : addAndLeave()
}

async function addAndLeave() {
  isRegisteringAnother = false
  if (await submit(draft.value)) {
    await router.push('/')
  }
}

async function addAndStartAnother() {
  isRegisteringAnother = true
  savedTitle.value = null
  const saved = await submit(draft.value)
  if (saved) {
    savedTitle.value = saved.title
    draft.value = nextDraft(draft.value)
    await nextTick()
    form.value?.focusTitle()
  }
}
</script>

<template>
  <RouterLink to="/" class="back">← Voltar à biblioteca</RouterLink>
  <h1>Adicionar exemplar</h1>
  <p class="subtitle">Comece pelo título. Os detalhes podem ficar para depois.</p>

  <div class="tabs">
    <button type="button" class="button primary" aria-pressed="true">Cadastro manual</button>
    <button type="button" class="button" title="Em breve" disabled>Buscar no catálogo</button>
  </div>

  <p v-if="savedTitle" class="card saved" role="status">“{{ savedTitle }}” foi adicionado.</p>

  <form class="card" novalidate @submit.prevent="submitForm">
    <FormStatus :message="errorMessage" />

    <fieldset class="plain" :disabled="isSaving">
      <div class="form-columns">
        <BookCover
          :title="draft.title || 'Título do livro'"
          :author="previewAuthor"
          :publisher="draft.publisher"
          :color="PREVIEW_COLOR"
        />
        <CopyForm ref="form" v-model="draft" :errors="fieldErrors" />
      </div>

      <div class="form-actions">
        <RouterLink to="/" class="cancel">Cancelar</RouterLink>
        <button type="button" class="button another" @click="addAndStartAnother">
          Adicionar e cadastrar outro
        </button>
        <button type="submit" class="button primary">
          {{ errorMessage ? 'Tentar novamente' : 'Adicionar ao acervo' }}
        </button>
      </div>
    </fieldset>
  </form>
</template>

<style scoped>
.tabs {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-top: 20px;
}

.saved {
  margin-bottom: 0;
}

.cancel {
  color: var(--color-text);
}
</style>
