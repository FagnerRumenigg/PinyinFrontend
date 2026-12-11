<script setup lang="ts">
import { useTemplateRef } from 'vue'

import { dataUrl, PREVIEW_COLOR } from '@/composables/coverImage'
import { PHOTO_ACCEPT } from '@/composables/photo'
import type { PhotoReading } from '@/composables/useBarcodeQueue'

import BookCover from './BookCover.vue'

defineProps<{ readings: PhotoReading[] }>()
const emit = defineEmits<{
  choose: [files: File[]]
  review: [reading: PhotoReading]
  /** The edition is not in the catalog: the person fills it in */
  manual: [reading: PhotoReading]
  retry: [reading: PhotoReading]
}>()

const input = useTemplateRef('input')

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
      Ler código de barras de uma foto
    </button>
    <p class="hint">Fotografe o código da contracapa. Dá para escolher várias fotos de uma vez.</p>

    <ul v-if="readings.length" aria-label="Fotos lidas" aria-live="polite">
      <li v-for="reading in readings" :key="reading.key">
        <template v-if="reading.edition">
          <BookCover
            :image="reading.edition.cover && dataUrl(reading.edition.cover)"
            :title="reading.edition.title"
            :color="PREVIEW_COLOR"
            aria-hidden="true"
          />
          <div class="about">
            <p class="title">{{ reading.edition.title }}</p>
            <p class="hint">ISBN {{ reading.isbn }}</p>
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
          {{ reading.problem ?? 'não consegui ler o código. Digite o ISBN na busca abaixo.' }}
        </p>

        <template v-else-if="reading.status === 'unavailable'">
          <p class="about">Não foi possível consultar o ISBN {{ reading.isbn }}.</p>
          <button type="button" class="button" @click="emit('retry', reading)">
            Tentar novamente
          </button>
        </template>

        <template v-else>
          <p class="about">
            {{
              reading.status === 'added'
                ? `ISBN ${reading.isbn}`
                : `O ISBN ${reading.isbn} não está no catálogo.`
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
</style>
