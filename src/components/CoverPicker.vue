<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import { openPhoto, PHOTO_ACCEPT } from '@/composables/photo'
import type { CoverImage } from '@/types/catalog'

import BookCover from './BookCover.vue'
import CoverFramingDialog from './CoverFramingDialog.vue'

// The preview of the cover, with what is needed to choose or remove its picture
defineProps<{
  image: string | null
  title: string
  color: string
  author?: string
  publisher?: string
  volume?: number | null
  /** Who provided the picture, to be credited */
  source?: string | null
}>()
const emit = defineEmits<{ pick: [image: CoverImage]; remove: [] }>()

const input = useTemplateRef('input')
const errorMessage = ref<string | null>(null)
// The photo being framed, before it becomes the cover
const photo = ref<string | null>(null)
const isOpening = ref(false)

async function choose(event: Event) {
  const field = event.target as HTMLInputElement
  const file = field.files?.[0]
  // Choosing the same file again must be noticed
  field.value = ''
  if (!file) {
    return
  }
  errorMessage.value = null
  isOpening.value = true
  try {
    photo.value = await openPhoto(file)
  } catch (error) {
    errorMessage.value = (error as Error).message
  } finally {
    isOpening.value = false
  }
}

function use(image: CoverImage) {
  photo.value = null
  emit('pick', image)
}

function remove() {
  errorMessage.value = null
  emit('remove')
}
</script>

<template>
  <div class="picker">
    <BookCover
      :image="image"
      :title="title"
      :color="color"
      :author="author"
      :publisher="publisher"
      :volume="volume"
    />
    <input
      ref="input"
      class="visually-hidden"
      type="file"
      :accept="PHOTO_ACCEPT"
      tabindex="-1"
      aria-hidden="true"
      @change="choose"
    />
    <button type="button" class="button" :disabled="isOpening" @click="input?.click()">
      {{ image ? 'Trocar capa' : 'Adicionar capa' }}
    </button>
    <button v-if="image" type="button" class="button" @click="remove">Remover imagem</button>
    <p v-if="isOpening" role="status">Abrindo a foto…</p>
    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>
    <p v-if="image && source" class="hint">Capa: {{ source }}</p>
    <p v-else-if="!image" class="hint">Opcional. Sem imagem, usamos uma capa de cor fixa.</p>
    <CoverFramingDialog v-if="photo" :photo="photo" @confirm="use" @close="photo = null" />
  </div>
</template>

<style scoped>
.picker {
  display: grid;
  gap: 12px;
  width: 200px;
  text-align: center;
}

.button {
  justify-content: center;
}

.error {
  color: var(--color-error);
}
</style>
