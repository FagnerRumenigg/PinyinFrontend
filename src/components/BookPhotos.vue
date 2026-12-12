<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'

import { dataUrl, PREVIEW_COLOR } from '@/composables/coverImage'
import { PHOTO_ACCEPT } from '@/composables/photo'
import type { PhotoReading } from '@/composables/usePhotoQueue'
import type { CatalogEdition } from '@/types/catalog'

import BookCover from './BookCover.vue'

const props = defineProps<{ readings: PhotoReading[] }>()
const emit = defineEmits<{
  choose: [files: File[]]
  review: [reading: PhotoReading]
  /** One of the books a title may be */
  pick: [reading: PhotoReading, edition: CatalogEdition]
  /** The edition is not in the catalog: the person fills it in */
  manual: [reading: PhotoReading]
  retry: [reading: PhotoReading]
  /** Check and register the books of all the photos together */
  batch: []
}>()

const input = useTemplateRef('input')

const isReading = computed(() => props.readings.some(({ status }) => status === 'reading'))
const registrable = computed(
  () =>
    props.readings.filter(({ status }) => ['found', 'choosing', 'missing'].includes(status)).length,
)

/** What was read as the title, with the volume and how many spines said it. */
function readTitle({ title, volume, spines }: PhotoReading): string {
  const details = [
    volume ? `volume ${volume}` : null,
    spines && spines > 1 ? `${spines} lombadas` : null,
  ]
    .filter(Boolean)
    .join(', ')
  return details ? `«${title}» (${details})` : `«${title}»`
}

const FOUND_BY = {
  barcode: 'Pelo código de barras',
  text: 'Pelo ISBN escrito na foto',
  title: 'Pelo título da capa',
} as const

function choose(event: Event) {
  const field = event.target as HTMLInputElement
  const files = [...(field.files ?? [])]
  // Choosing the same file again must be noticed
  field.value = ''
  if (files.length) {
    emit('choose', files)
  }
}
</script>

<template>
  <div class="card">
    <input
      ref="input"
      class="visually-hidden"
      type="file"
      multiple
      :accept="PHOTO_ACCEPT"
      tabindex="-1"
      aria-hidden="true"
      @change="choose"
    />
    <button type="button" class="button" @click="input?.click()">
      Identificar livros por foto
    </button>
    <p class="hint">
      Fotografe a contracapa, com o código de barras ou o ISBN, ou a capa. Dá para escolher várias
      fotos de uma vez.
    </p>

    <button
      v-if="registrable > 1 && !isReading"
      type="button"
      class="button primary batch"
      @click="emit('batch')"
    >
      Conferir e cadastrar os {{ registrable }} livros lidos
    </button>

    <ul v-if="readings.length" aria-label="Fotos lidas" aria-live="polite">
      <li v-for="reading in readings" :key="reading.key">
        <template v-if="reading.status === 'choosing'">
          <div class="about">
            <p>{{ reading.fileName }}: li {{ readTitle(reading) }}. Qual destes é o livro?</p>
            <ul class="candidates" :aria-label="`Livros possíveis para ${reading.fileName}`">
              <li v-for="candidate in reading.candidates" :key="candidate.isbn">
                <BookCover
                  :image="candidate.cover && dataUrl(candidate.cover)"
                  :title="candidate.title"
                  :color="PREVIEW_COLOR"
                  aria-hidden="true"
                />
                <div class="about">
                  <p class="title">{{ candidate.title }}</p>
                  <p class="hint">{{ candidate.authors.join(', ') }}</p>
                </div>
                <button
                  type="button"
                  class="button"
                  :aria-label="`Revisar ${candidate.title}`"
                  @click="emit('pick', reading, candidate)"
                >
                  Revisar
                </button>
              </li>
            </ul>
          </div>
        </template>

        <template v-else-if="reading.edition">
          <BookCover
            :image="reading.edition.cover && dataUrl(reading.edition.cover)"
            :title="reading.edition.title"
            :color="PREVIEW_COLOR"
            aria-hidden="true"
          />
          <div class="about">
            <p class="title">{{ reading.edition.title }}</p>
            <p class="hint">ISBN {{ reading.edition.isbn }} · {{ FOUND_BY[reading.by!] }}</p>
          </div>
          <p v-if="reading.status === 'added'">Adicionado</p>
          <button
            v-else
            type="button"
            class="button"
            :aria-label="`Revisar ${reading.edition.title}`"
            @click="emit('review', reading)"
          >
            Revisar
          </button>
        </template>

        <p v-else-if="reading.status === 'reading'" class="about">Lendo {{ reading.fileName }}…</p>

        <p v-else-if="reading.status === 'unreadable'" class="about">
          {{ reading.fileName }}:
          {{
            reading.problem ??
            'não achei código de barras, ISBN nem título legível. Digite o ISBN na busca abaixo.'
          }}
        </p>

        <template v-else-if="reading.status === 'unavailable'">
          <p class="about">
            Não foi possível consultar o catálogo para
            {{ reading.isbn ?? readTitle(reading) }}.
          </p>
          <button type="button" class="button" @click="emit('retry', reading)">
            Tentar novamente
          </button>
        </template>

        <template v-else>
          <p class="about">
            {{
              reading.isbn
                ? reading.status === 'added'
                  ? `ISBN ${reading.isbn}`
                  : `O ISBN ${reading.isbn} não está no catálogo.`
                : `${reading.fileName}: li ${readTitle(reading)}, mas não achei no catálogo.`
            }}
          </p>
          <p v-if="reading.status === 'added'">Adicionado</p>
          <button v-else type="button" class="button" @click="emit('manual', reading)">
            Preencher à mão
          </button>
        </template>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.batch {
  margin-top: 16px;
}

ul {
  margin-top: 16px;
  list-style: none;
}

li {
  --cover-width: 60px;

  display: flex;
  align-items: center;
  gap: 20px;
  padding: 12px 0;
  border-top: 1px solid var(--color-accent);
}

.about {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.title {
  font-size: 1.2rem;
  font-weight: 700;
}

.candidates {
  margin-top: 8px;
}

.candidates li {
  --cover-width: 44px;

  padding: 8px 0;
}
</style>
