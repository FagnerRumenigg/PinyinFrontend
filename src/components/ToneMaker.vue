<script setup lang="ts">
import { computed, ref } from 'vue'

import { saveCustomTone } from '@/api/coverTonesApi'
import { toHex, type WheelColor } from '@/composables/toneColor'
import { useSubmission } from '@/composables/useSubmission'

import BookCover from './BookCover.vue'
import ColorWheel from './ColorWheel.vue'
import FormStatus from './FormStatus.vue'

const emit = defineEmits<{ saved: [] }>()

/** A peach to start from, so the wheel shows what it does. */
const color = ref<WheelColor>({ hue: 25, saturation: 0.4, brightness: 0.9 })
const hex = computed(() => toHex(color.value))
const { isSaving, errorMessage, fieldErrors, submit } = useSubmission(saveCustomTone)

const brightness = computed({
  get: () => Math.round(color.value.brightness * 100),
  set: (percent: number) => {
    color.value = { ...color.value, brightness: percent / 100 }
  },
})

async function save() {
  if (await submit(hex.value)) {
    emit('saved')
  }
}
</script>

<template>
  <div class="maker">
    <ColorWheel v-model="color" />
    <div class="controls">
      <label>
        Claro e escuro
        <input v-model.number="brightness" type="range" min="5" max="100" />
      </label>
      <p>
        Código do tom: <strong>{{ hex }}</strong>
      </p>
      <FormStatus :message="fieldErrors.color ?? errorMessage" />
      <button type="button" class="button" :disabled="isSaving" @click="save">Salvar tom</button>
    </div>
    <BookCover class="sample" title="Assim fica a capa" :color="hex" aria-hidden="true" />
  </div>
</template>

<style scoped>
.maker {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 24px;
  margin-top: 16px;
}

.controls {
  display: grid;
  justify-items: start;
  gap: 12px;
}

label {
  display: grid;
  gap: 6px;
}

input {
  width: 220px;
}

.sample {
  --cover-width: 110px;
}
</style>
