<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { onBeforeRouteLeave, RouterLink, useRoute, useRouter } from 'vue-router'

import { updateCopy } from '@/api/copiesApi'
import BackLink from '@/components/BackLink.vue'
import CopyEditForm from '@/components/CopyEditForm.vue'
import CoverPicker from '@/components/CoverPicker.vue'
import FormStatus from '@/components/FormStatus.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import { splitAuthors, toDraft, type CopyDraft } from '@/composables/copyDraft'
import { COVER_NOT_SAVED, dataUrl, withCover, type CoverChange } from '@/composables/coverImage'
import { useCopy } from '@/composables/useCopy'
import { useCopySubmission } from '@/composables/useCopySubmission'
import { useCoverImage } from '@/composables/useCoverImage'
import { useEscapeKey } from '@/composables/useEscapeKey'
import { useNotice } from '@/composables/useNotice'
import { previousAddress } from '@/router/previous'

const route = useRoute()
const router = useRouter()
const id = Number(route.params.id)
const details = { name: 'copy', params: { id } }

const { copy, errorMessage: loadError, load } = useCopy(id)
const { notify } = useNotice()
const coverChange = shallowRef<CoverChange>(undefined)
const savedImage = useCoverImage(() => copy.value)
const image = computed(() => {
  if (coverChange.value === undefined) {
    return savedImage.value
  }
  return coverChange.value && dataUrl(coverChange.value)
})
const { isSaving, errorMessage, fieldErrors, submit } = useCopySubmission(
  withCover(
    (request) => updateCopy(id, request),
    () => coverChange.value,
    () => notify(COVER_NOT_SAVED),
  ),
)
const draft = ref<CopyDraft | null>(null)
let isSaved = false

const hasChanges = computed(
  () =>
    !!copy.value &&
    (coverChange.value !== undefined ||
      JSON.stringify(draft.value) !== JSON.stringify(toDraft(copy.value))),
)
const previewVolume = computed(() =>
  draft.value?.volumeKind === 'numbered' ? Number(draft.value.volumeNumber) || null : null,
)

async function loadDraft() {
  await load()
  draft.value = copy.value && toDraft(copy.value)
}

/** Returns to the details, undoing the history step that led here when possible. */
function leave() {
  return previousAddress(router, 'copy') ? router.back() : router.replace(details)
}

async function save() {
  if (draft.value && (await submit(draft.value))) {
    isSaved = true
    leave()
  }
}

onBeforeRouteLeave(
  () => isSaved || !hasChanges.value || window.confirm('Descartar as alterações não salvas?'),
)
useEscapeKey(leave)
loadDraft()
</script>

<template>
  <BackLink :to="details" label="Voltar ao exemplar" />
  <h1>Editar exemplar</h1>
  <p class="subtitle">Apenas o título é obrigatório.</p>

  <LoadFailure v-if="loadError" :message="loadError" @retry="loadDraft" />
  <p v-else-if="!copy || !draft" role="status">Carregando…</p>
  <form v-else class="card" novalidate @submit.prevent="save">
    <FormStatus :message="errorMessage" />

    <fieldset class="plain" :disabled="isSaving">
      <div class="form-columns">
        <CoverPicker
          :image="image"
          :title="draft.title || 'Título do livro'"
          :author="splitAuthors(draft.authors).join(', ')"
          :publisher="draft.publisher"
          :volume="previewVolume"
          :color="copy.fallbackCoverColor"
          @pick="coverChange = $event"
          @remove="coverChange = null"
        />
        <CopyEditForm v-model="draft" :errors="fieldErrors" />
      </div>

      <div class="form-actions">
        <RouterLink :to="details" class="button cancel">Cancelar</RouterLink>
        <button type="submit" class="button primary">
          {{ errorMessage ? 'Tentar novamente' : 'Salvar alterações' }}
        </button>
      </div>
    </fieldset>
  </form>
</template>
