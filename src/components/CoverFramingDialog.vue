<script setup lang="ts">
import 'vue-advanced-cropper/dist/style.css'

import { useTemplateRef } from 'vue'
import { Cropper } from 'vue-advanced-cropper'

import { COVER_ASPECT, toCoverImage } from '@/composables/photo'
import type { CoverImage } from '@/types/catalog'

import ModalDialog from './ModalDialog.vue'

// Chooses which part of a photo becomes the cover
defineProps<{ photo: string }>()
const emit = defineEmits<{ confirm: [image: CoverImage]; close: [] }>()

const FRAME = { width: 240, height: 240 / COVER_ASPECT }
const ZOOM_STEP = 1.2
const MOVE_STEP = 20

const cropper = useTemplateRef('cropper')

const zoomIn = () => cropper.value?.zoom(ZOOM_STEP)
const zoomOut = () => cropper.value?.zoom(1 / ZOOM_STEP)
const move = (left: number, top: number) => cropper.value?.move(left, top)

// The framing starts with as much of the photo as the frame can hold
const showWholePhoto = () => cropper.value?.zoom(0.01)

function confirm() {
  const framed = cropper.value?.getResult().canvas
  if (framed) {
    emit('confirm', toCoverImage(framed))
  }
}
</script>

<template>
  <ModalDialog
    class="framing"
    title="Ajustar capa"
    subtitle="Arraste a foto até o quadro mostrar o que você quer."
    @close="emit('close')"
  >
    <div
      class="area"
      tabindex="0"
      role="group"
      aria-label="Enquadramento. Use as setas para mover e as teclas mais e menos para o zoom."
      @keydown.left.prevent="move(-MOVE_STEP, 0)"
      @keydown.right.prevent="move(MOVE_STEP, 0)"
      @keydown.up.prevent="move(0, -MOVE_STEP)"
      @keydown.down.prevent="move(0, MOVE_STEP)"
      @keydown="($event.key === '+' && zoomIn()) || ($event.key === '-' && zoomOut())"
    >
      <Cropper
        ref="cropper"
        class="cropper"
        :src="photo"
        :stencil-size="FRAME"
        :stencil-props="{ handlers: {}, movable: false, resizable: false }"
        image-restriction="stencil"
        :check-orientation="false"
        @ready="showWholePhoto"
      />
    </div>

    <div class="actions">
      <button type="button" class="button" @click="zoomOut">Afastar</button>
      <button type="button" class="button" @click="zoomIn">Aproximar</button>
      <span class="space" />
      <button type="button" class="button" @click="emit('close')">Cancelar</button>
      <button type="button" class="button primary" @click="confirm">Usar</button>
    </div>
  </ModalDialog>
</template>

<style scoped>
/* The picker around it centers its own texts */
.framing {
  text-align: start;
}

.area {
  margin-top: 18px;
}

.cropper {
  height: min(400px, 55vh);
  background: #1c1c1a;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 18px;
}

.space {
  flex: 1;
}
</style>
