<script setup lang="ts" generic="Value extends string">
import { isAnimated } from '@/composables/animations'
import { clearOpening } from '@/composables/bookOpening'
import { withTransition } from '@/composables/motion'

import AppIcon, { type IconName } from './AppIcon.vue'

/** Buttons side by side, of which one is chosen. */
const chosen = defineModel<Value>({ required: true })
defineProps<{ label: string; options: { value: Value; label: string; icon: IconName }[] }>()

function choose(value: Value) {
  if (value === chosen.value) {
    return
  }
  // The book opened last is not opening now, only changing its looks
  clearOpening()
  if (isAnimated('screens')) {
    withTransition(() => (chosen.value = value))
  } else {
    chosen.value = value
  }
}
</script>

<template>
  <div class="options" role="group" :aria-label="label">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="button"
      :class="{ primary: chosen === option.value }"
      :aria-pressed="chosen === option.value"
      @click="choose(option.value)"
    >
      <AppIcon :name="option.icon" />
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.options {
  display: flex;
  gap: 8px;
}
</style>
