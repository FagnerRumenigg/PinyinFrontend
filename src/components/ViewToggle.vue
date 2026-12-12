<script setup lang="ts">
import type { LibraryMode } from '@/composables/useLibraryView'

import type { IconName } from './AppIcon.vue'
import OptionToggle from './OptionToggle.vue'

const mode = defineModel<LibraryMode>({ required: true })

const OPTIONS = [
  { value: 'shelf', label: 'Estante', icon: 'shelf' },
  { value: 'list', label: 'Lista', icon: 'list' },
] satisfies { value: LibraryMode; label: string; icon: IconName }[]
</script>

<template>
  <OptionToggle v-model="mode" label="Modo de exibição" :options="OPTIONS" />
</template>
