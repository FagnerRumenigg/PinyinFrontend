<script setup lang="ts">
import { nextTick } from 'vue'

import { useSuggestions, wholeValue, type TypedValue } from '@/composables/useSuggestions'

// The attributes of a text field go to the input, not to the list beside it
defineOptions({ inheritAttrs: false })

const value = defineModel<string>({ required: true })
const props = withDefaults(
  defineProps<{
    id: string
    find: (query: string) => Promise<string[]>
    split?: (text: string) => TypedValue
  }>(),
  { split: wholeValue },
)

const { options, suggest } = useSuggestions(
  () => props.split(value.value),
  (query) => props.find(query),
)

async function type(event: Event) {
  value.value = (event.target as HTMLInputElement).value
  // The model only holds the new text after the screen is updated
  await nextTick()
  await suggest()
}
</script>

<template>
  <input
    v-bind="$attrs"
    :id="id"
    :value="value"
    :list="`${id}-options`"
    autocomplete="off"
    @focus="suggest"
    @input="type"
  />
  <datalist :id="`${id}-options`">
    <option v-for="option in options" :key="option" :value="option" />
  </datalist>
</template>
