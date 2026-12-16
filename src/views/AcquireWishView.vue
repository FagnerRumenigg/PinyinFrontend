<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { acquireWish, getWish } from '@/api/wishesApi'
import BackLink from '@/components/BackLink.vue'
import CopyForm from '@/components/CopyForm.vue'
import CoverPicker from '@/components/CoverPicker.vue'
import FormStatus from '@/components/FormStatus.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import { rememberMoment } from '@/composables/copyMoments'
import { emptyDraft, joinAuthors, splitAuthors, type CopyDraft } from '@/composables/copyDraft'
import { COVER_NOT_SAVED, dataUrl, withCover } from '@/composables/coverImage'
import { useCopySubmission } from '@/composables/useCopySubmission'
import { useLoaded } from '@/composables/useLoaded'
import { useNotice } from '@/composables/useNotice'
import type { CoverImage } from '@/types/catalog'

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
const cover = shallowRef<CoverImage | null>(null)
let isCoverLost = false
const { isSaving, errorMessage, fieldErrors, submit } = useCopySubmission(
  withCover(
    (request) => acquireWish(id, request),
    () => cover.value ?? undefined,
    () => (isCoverLost = true),
  ),
)

const previewAuthor = computed(() => splitAuthors(draft.value?.authors ?? '').join(', '))

async function save() {
  const copy = draft.value && (await submit(draft.value))
  if (copy) {
    rememberMoment(copy.id, 'arrived')
    notify(
      isCoverLost
        ? COVER_NOT_SAVED
        : `“${copy.title}” foi adicionado ao acervo e o desejo foi realizado.`,
    )
    await router.push({ name: 'wishes' })
  }
}

load()
</script>

<template>
  <BackLink :to="{ name: 'wishes' }" label="Voltar ao Quero comprar" />
  <h1>Já adquiri</h1>
  <p class="subtitle">Cadastre o exemplar que chegou. Apenas o título é obrigatório.</p>

  <LoadFailure v-if="loadError" :message="loadError" @retry="load" />
  <p v-else-if="!wish || !draft" role="status">Carregando…</p>
  <form v-else class="card" novalidate @submit.prevent="save">
    <FormStatus :message="errorMessage" />

    <fieldset class="plain" :disabled="isSaving">
      <div class="form-columns">
        <CoverPicker
          :image="cover && dataUrl(cover)"
          :title="draft.title || 'Título do livro'"
          :author="previewAuthor"
          :publisher="draft.publisher"
          :color="wish.fallbackCoverColor"
          @pick="cover = $event"
          @remove="cover = null"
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
