<script setup lang="ts">
import { computed } from 'vue'

import { toHex, wheelPoint, type WheelColor } from '@/composables/toneColor'

const color = defineModel<WheelColor>({ required: true })

const HUE_STEP = 5
const SATURATION_STEP = 0.05

/** Where the mark of the chosen color stays, in percentages of the wheel. */
const mark = computed(() => {
  const angle = (color.value.hue * Math.PI) / 180
  const distance = color.value.saturation * 50
  return {
    left: `${50 + Math.sin(angle) * distance}%`,
    top: `${50 - Math.cos(angle) * distance}%`,
    backgroundColor: toHex(color.value),
  }
})

function pick(event: PointerEvent) {
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const radius = box.width / 2
  const x = event.clientX - box.left - radius
  const y = event.clientY - box.top - radius
  color.value = { ...color.value, ...wheelPoint(x, y, radius) }
}

function press(event: PointerEvent) {
  // The color keeps following the pointer when it leaves the wheel
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
  pick(event)
}

function drag(event: PointerEvent) {
  if (event.buttons === 1) {
    pick(event)
  }
}

function turn(degrees: number) {
  color.value = { ...color.value, hue: (color.value.hue + degrees + 360) % 360 }
}

function saturate(amount: number) {
  const saturation = Math.min(1, Math.max(0, color.value.saturation + amount))
  color.value = { ...color.value, saturation }
}
</script>

<template>
  <div
    class="wheel"
    role="slider"
    tabindex="0"
    aria-label="Roda de cores: as setas para os lados mudam a cor, para cima e para baixo, a força"
    aria-valuemin="0"
    aria-valuemax="360"
    :aria-valuenow="Math.round(color.hue)"
    :aria-valuetext="toHex(color)"
    @pointerdown="press"
    @pointermove="drag"
    @keydown.left.prevent="turn(-HUE_STEP)"
    @keydown.right.prevent="turn(HUE_STEP)"
    @keydown.up.prevent="saturate(SATURATION_STEP)"
    @keydown.down.prevent="saturate(-SATURATION_STEP)"
  >
    <span class="colors" :style="{ filter: `brightness(${color.brightness})` }" />
    <span class="mark" :style="mark" />
  </div>
</template>

<style scoped>
.wheel {
  position: relative;
  width: 170px;
  height: 170px;
  border-radius: 50%;
  cursor: crosshair;
  touch-action: none;
}

.colors {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background:
    radial-gradient(circle closest-side, #fff, rgb(255 255 255 / 0%)),
    conic-gradient(red, yellow, lime, aqua, blue, fuchsia, red);
}

.mark {
  position: absolute;
  width: 16px;
  height: 16px;
  border: 2px solid #fff;
  border-radius: 50%;
  box-shadow: 0 0 0 1px #000;
  translate: -50% -50%;
}
</style>
