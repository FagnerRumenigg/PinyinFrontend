<script setup lang="ts">
import type { Named } from '@/composables/useGrowingOptions'

/** A select whose last option brings the next page of options. */
const chosen = defineModel<number | null>({ required: true })
defineProps<{
  options: Named[]
  hasMore: boolean
  moreLabel: string
  /** The option that chooses none, when choosing none is possible */
  emptyLabel?: string
}>()
const emit = defineEmits<{ more: [] }>()

const MORE = 'more'

function choose(event: Event) {
  const select = event.target as HTMLSelectElement
  if (select.value === MORE) {
    // Asking for more is not a choice: what was chosen stays
    select.value = String(chosen.value ?? '')
    emit('more')
    return
  }
  chosen.value = Number(select.value) || null
}
</script>

<template>
  <select :value="chosen ?? ''" @change="choose">
    <option v-if="emptyLabel" value="">{{ emptyLabel }}</option>
    <option v-for="option in options" :key="option.id" :value="option.id">{{ option.name }}</option>
    <option v-if="hasMore" :value="MORE">{{ moreLabel }}</option>
  </select>
</template>
