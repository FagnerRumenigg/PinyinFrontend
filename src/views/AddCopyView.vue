<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useTemplateRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { createCopy } from '@/api/copiesApi'
import BatchRegistration from '@/components/BatchRegistration.vue'
import BookPhotos from '@/components/BookPhotos.vue'
import CatalogSearch from '@/components/CatalogSearch.vue'
import CopyForm from '@/components/CopyForm.vue'
import CopyReviewForm from '@/components/CopyReviewForm.vue'
import CoverPicker from '@/components/CoverPicker.vue'
import FormStatus from '@/components/FormStatus.vue'
import { draftFromEdition, initialDraft, nextDraft, splitAuthors } from '@/composables/copyDraft'
import { COVER_NOT_SAVED, dataUrl, PREVIEW_COLOR, withCover } from '@/composables/coverImage'
import { rememberMoment } from '@/composables/copyMoments'
import { usePhotoQueue, type PhotoReading } from '@/composables/usePhotoQueue'
import { useCopySubmission } from '@/composables/useCopySubmission'
import { useNotice } from '@/composables/useNotice'
import type { CatalogEdition, CoverImage } from '@/types/catalog'

const router = useRouter()
const { notify } = useNotice()
const form = useTemplateRef('form')
const tab = ref<'manual' | 'catalog'>('manual')
const savedTitle = ref<string | null>(null)

// What is typed by hand and what is under review are kept apart, so that neither is lost
const manualDraft = ref(initialDraft(useRoute().query))
const manualCover = shallowRef<CoverImage | null>(null)
const edition = shallowRef<CatalogEdition | null>(null)
const reviewDraft = ref(initialDraft({}))
const reviewCover = shallowRef<CoverImage | null>(null)

// The search stays alive behind the review, to go back to its results
const hasOpenedCatalog = ref(false)
const searchNumber = ref(0)
const photos = usePhotoQueue()
const isBatchOpen = ref(false)

const draft = computed(() => (edition.value ? reviewDraft.value : manualDraft.value))
const cover = computed(() => (edition.value ? reviewCover.value : manualCover.value))
const isFormShown = computed(() => tab.value === 'manual' || !!edition.value)

const { isSaving, errorMessage, fieldErrors, submit, clear } = useCopySubmission(
  withCover(
    createCopy,
    () => cover.value ?? undefined,
    () => notify(COVER_NOT_SAVED),
  ),
)

function openCatalog() {
  photos.forget()
  clear()
  hasOpenedCatalog.value = true
  tab.value = 'catalog'
}

function openManual() {
  clear()
  tab.value = 'manual'
}

function review(selected: CatalogEdition) {
  clear()
  savedTitle.value = null
  reviewDraft.value = draftFromEdition(selected)
  reviewCover.value = selected.cover
  edition.value = selected
}

function chooseManual() {
  photos.forget()
  openManual()
}

function reviewFromSearch(selected: CatalogEdition) {
  photos.forget()
  review(selected)
}

function reviewFromPhoto(reading: PhotoReading) {
  photos.choose(reading.key)
  review(reading.edition!)
}

function pickFromPhoto(reading: PhotoReading, selected: CatalogEdition) {
  photos.pick(reading.key, selected)
  review(selected)
}

function typeFromPhoto(reading: PhotoReading) {
  photos.choose(reading.key)
  savedTitle.value = null
  typeInstead({ isbn: reading.isbn, title: reading.title })
}

/** Back to the list of photos, for the next book of the pile. */
function showPhotos(addedTitle: string) {
  if (!edition.value) {
    manualDraft.value = initialDraft({})
    manualCover.value = null
  }
  openCatalog()
  edition.value = null
  savedTitle.value = addedTitle
}

function registerBatch(keys: number[]) {
  photos.markAddedAll(keys)
  notify(keys.length === 1 ? '1 livro cadastrado.' : `${keys.length} livros cadastrados.`)
}

function backToResults() {
  photos.forget()
  clear()
  edition.value = null
}

function typeInstead(typed: { title?: string; isbn?: string }) {
  manualDraft.value = { ...manualDraft.value, ...typed }
  openManual()
}

function pickCover(image: CoverImage) {
  ;(edition.value ? reviewCover : manualCover).value = image
}

function removeCoverImage() {
  ;(edition.value ? reviewCover : manualCover).value = null
}

// "Tentar novamente" repeats the action that failed
let isRegisteringAnother = false

function submitForm() {
  return errorMessage.value && isRegisteringAnother ? addAndStartAnother() : addAndLeave()
}

async function addAndLeave() {
  isRegisteringAnother = false
  const saved = await submit(draft.value)
  if (saved) {
    rememberMoment(saved.id, 'arrived')
    if (photos.markAdded() && photos.hasPending.value) {
      showPhotos(saved.title)
      return
    }
    await router.push('/')
  }
}

async function addAndStartAnother() {
  isRegisteringAnother = true
  savedTitle.value = null
  const saved = await submit(draft.value)
  if (!saved) {
    return
  }
  savedTitle.value = saved.title
  if (photos.markAdded()) {
    showPhotos(saved.title)
    return
  }
  if (edition.value) {
    // A new search, for the next book
    edition.value = null
    searchNumber.value++
    return
  }
  manualDraft.value = nextDraft(manualDraft.value)
  manualCover.value = null
  await nextTick()
  form.value?.focusTitle()
}
</script>

<template>
  <button v-if="edition" type="button" class="back as-link" @click="backToResults">
    ← Voltar aos resultados
  </button>
  <RouterLink v-else to="/" class="back">← Voltar à biblioteca</RouterLink>

  <h1>{{ edition ? 'Revisar exemplar' : 'Adicionar exemplar' }}</h1>
  <p v-if="edition" class="subtitle">
    Confira os dados encontrados. Você pode corrigir tudo antes de adicionar.
  </p>
  <p v-else-if="tab === 'catalog'" class="subtitle">
    Encontre uma edição e revise os dados antes de adicionar.
  </p>
  <p v-else class="subtitle">Comece pelo título. Os detalhes podem ficar para depois.</p>

  <p v-if="edition" class="badge">Dados preenchidos pelo catálogo</p>
  <div v-else class="tabs">
    <button
      type="button"
      class="button"
      :class="{ primary: tab === 'manual' }"
      :aria-pressed="tab === 'manual'"
      @click="chooseManual"
    >
      Cadastro manual
    </button>
    <button
      type="button"
      class="button"
      :class="{ primary: tab === 'catalog' }"
      :aria-pressed="tab === 'catalog'"
      @click="openCatalog"
    >
      Buscar no catálogo
    </button>
  </div>

  <p v-if="savedTitle" class="card saved" role="status">“{{ savedTitle }}” foi adicionado.</p>

  <BatchRegistration
    v-if="isBatchOpen"
    :readings="photos.readings.value"
    @registered="registerBatch"
    @back="isBatchOpen = false"
  />

  <BookPhotos
    v-if="hasOpenedCatalog"
    v-show="tab === 'catalog' && !edition && !isBatchOpen"
    :readings="photos.readings.value"
    @choose="photos.read"
    @review="reviewFromPhoto"
    @pick="pickFromPhoto"
    @manual="typeFromPhoto"
    @retry="(reading) => photos.retry(reading.key)"
    @batch="isBatchOpen = true"
  />

  <CatalogSearch
    v-if="hasOpenedCatalog"
    v-show="tab === 'catalog' && !edition && !isBatchOpen"
    :key="searchNumber"
    @select="reviewFromSearch"
    @manual="typeInstead"
  />

  <form v-if="isFormShown" class="card" novalidate @submit.prevent="submitForm">
    <FormStatus :message="errorMessage" />

    <fieldset class="plain" :disabled="isSaving">
      <div class="form-columns">
        <CoverPicker
          :image="cover && dataUrl(cover)"
          :source="edition?.cover === cover ? edition?.cover?.source : null"
          :title="draft.title || 'Título do livro'"
          :author="splitAuthors(draft.authors).join(', ')"
          :publisher="draft.publisher"
          :color="PREVIEW_COLOR"
          @pick="pickCover"
          @remove="removeCoverImage"
        />
        <CopyReviewForm v-if="edition" v-model="reviewDraft" :errors="fieldErrors" />
        <CopyForm v-else ref="form" v-model="manualDraft" :errors="fieldErrors" />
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

.as-link {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.badge {
  display: inline-block;
  margin-top: 12px;
  padding: 3px 16px;
  border: 1px solid var(--color-accent);
  border-radius: 999px;
}

.saved {
  margin-bottom: 0;
}

.cancel {
  color: var(--color-text);
}
</style>
