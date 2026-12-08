<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import BookCover from '@/components/BookCover.vue'
import CopyForm from '@/components/CopyForm.vue'
import { emptyDraft, initialDraft, splitAuthors } from '@/composables/copyDraft'
import { useCopyRegistration } from '@/composables/useCopyRegistration'

// Neutral color of the preview; the definitive one is drawn when the copy is saved
const PREVIEW_COLOR = '#3f3f3b'

const router = useRouter()
const form = useTemplateRef('form')
const draft = ref(initialDraft(useRoute().query))
const savedTitle = ref<string | null>(null)
const { isSaving, errorMessage, fieldErrors, register } = useCopyRegistration()

const previewAuthor = computed(() => splitAuthors(draft.value.authors).join(', '))

async function addAndLeave() {
  if (await register(draft.value)) {
    await router.push('/')
  }
}

async function addAndStartAnother() {
  savedTitle.value = null
  const saved = await register(draft.value)
  if (saved) {
    savedTitle.value = saved.title
    draft.value = emptyDraft()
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

  <form class="card" novalidate @submit.prevent="addAndLeave">
    <p v-if="errorMessage" class="error failure" role="alert">
      Não foi possível salvar. {{ errorMessage }} O que você preencheu continua aqui.
    </p>

    <fieldset :disabled="isSaving">
      <div class="columns">
        <BookCover
          :title="draft.title || 'Título do livro'"
          :author="previewAuthor"
          :publisher="draft.publisher"
          :color="PREVIEW_COLOR"
        />
        <CopyForm ref="form" v-model="draft" :errors="fieldErrors" />
      </div>

      <div class="actions">
        <RouterLink to="/" class="cancel">Cancelar</RouterLink>
        <button type="button" class="button another" @click="addAndStartAnother">
          Adicionar e cadastrar outro
        </button>
        <button type="submit" class="button primary">Adicionar ao acervo</button>
      </div>
    </fieldset>
  </form>
</template>

<style scoped>
.back,
.cancel {
  color: var(--color-text);
}

.back {
  display: inline-block;
  margin-bottom: 14px;
}

.tabs {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-top: 20px;
}

.saved,
.failure {
  margin-bottom: 0;
}

.failure {
  margin-bottom: 20px;
}

fieldset {
  min-width: 0;
  border: 0;
}

.columns {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 36px;
  align-items: start;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  align-items: center;
  margin-top: 28px;
  padding-top: 20px;
  border-top: 1px solid var(--color-accent);
}

.cancel {
  margin-right: auto;
}

@media (max-width: 900px) {
  .columns {
    grid-template-columns: 1fr;
    justify-items: center;
  }

  .columns > :last-child {
    justify-self: stretch;
  }
}
</style>
