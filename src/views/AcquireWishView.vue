<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { acquireWish, getWish } from '@/api/wishesApi'
import BookCover from '@/components/BookCover.vue'
import CopyForm from '@/components/CopyForm.vue'
import FormStatus from '@/components/FormStatus.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import { emptyDraft, joinAuthors, splitAuthors, type CopyDraft } from '@/composables/copyDraft'
import { useCopySubmission } from '@/composables/useCopySubmission'
import { useLoaded } from '@/composables/useLoaded'
import { useNotice } from '@/composables/useNotice'

const id = Number(useRoute().params.id)
const router = useRouter()
const { notify } = useNotice()
const draft = ref<CopyDraft | null>(null)
const {
  value: wish,
  errorMessage: loadError,
  load,
} = useLoaded(async () => {
  const found = await getWish(id)
  draft.value = { ...emptyDraft(), title: found.title, authors: joinAuthors(found.authors) }
  return found
})
const { isSaving, errorMessage, fieldErrors, submit } = useCopySubmission((request) =>
  acquireWish(id, request),
)

const previewAuthor = computed(() => splitAuthors(draft.value?.authors ?? '').join(', '))

async function save() {
  const copy = draft.value && (await submit(draft.value))
  if (copy) {
    notify(`“${copy.title}” foi adicionado ao acervo e o desejo foi realizado.`)
    await router.push({ name: 'wishes' })
  }
}

load()
</script>

<template>
  <RouterLink :to="{ name: 'wishes' }" class="back">← Voltar ao Quero comprar</RouterLink>
  <h1>Já adquiri</h1>
  <p class="subtitle">Cadastre o exemplar que chegou. Apenas o título é obrigatório.</p>

  <LoadFailure v-if="loadError" :message="loadError" @retry="load" />
  <p v-else-if="!wish || !draft" role="status">Carregando…</p>
  <form v-else class="card" novalidate @submit.prevent="save">
    <FormStatus :message="errorMessage" />

    <fieldset class="plain" :disabled="isSaving">
      <div class="form-columns">
        <BookCover
          :title="draft.title || 'Título do livro'"
          :author="previewAuthor"
          :publisher="draft.publisher"
          :color="wish.fallbackCoverColor"
        />
        <CopyForm v-model="draft" :errors="fieldErrors" />
      </div>

      <div class="form-actions">
        <RouterLink :to="{ name: 'wishes' }" class="button cancel">Cancelar</RouterLink>
        <button type="submit" class="button primary">
          {{ errorMessage ? 'Tentar novamente' : 'Adicionar ao acervo' }}
        </button>
      </div>
    </fieldset>
  </form>
</template>
