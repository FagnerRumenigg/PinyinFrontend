<script setup lang="ts">
import { computed } from 'vue'

import { toneName } from '@/composables/toneNames'

/** A tone shown as a little cover, with its mark on it. */
const props = defineProps<{ color: string; selected: string[]; busy: boolean }>()
const emit = defineEmits<{ toggle: [color: string] }>()

const isChosen = computed(() => props.selected.includes(props.color))
/** At least one tone stays marked. */
const isOnlyOne = computed(() => isChosen.value && props.selected.length === 1)
</script>

<template>
  <label :style="{ backgroundColor: color }" :title="toneName(color)">
    <input
      type="checkbox"
      :value="color"
      :checked="isChosen"
      :disabled="busy || isOnlyOne"
      @change="emit('toggle', color)"
    />
    <span class="visually-hidden">{{ toneName(color) }}</span>
  </label>
</template>

<style scoped>
label {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  width: 46px;
  height: 66px;
  padding-bottom: 8px;
  border: 1px solid #d9b45c;
  border-radius: 6px;
  cursor: pointer;
}

label:has(:checked) {
  outline: 3px solid var(--color-emphasis);
  outline-offset: 2px;
}

label:has(:focus-visible) {
  outline: 3px solid var(--color-accent);
  outline-offset: 2px;
}

input {
  width: 18px;
  height: 18px;
  accent-color: #d9b45c;
}
</style>
