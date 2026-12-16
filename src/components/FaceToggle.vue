<script setup lang="ts">
import type { BookFace } from '@/composables/useBookFace'

import type { IconName } from './AppIcon.vue'
import OptionToggle from './OptionToggle.vue'

const face = defineModel<BookFace>({ required: true })

const OPTIONS = [
  { value: 'cover', label: 'De frente', icon: 'front' },
  { value: 'spine', label: 'Lombada', icon: 'shelf' },
  { value: 'pile', label: 'Pilha', icon: 'layers' },
] satisfies { value: BookFace; label: string; icon: IconName }[]
</script>

<template>
  <OptionToggle v-model="face" label="Livros" :options="OPTIONS" />
</template>
