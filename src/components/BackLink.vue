<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'

import ButtonContent from './ButtonContent.vue'

/** The way back at the top of a screen: its name or an arrow, as chosen in the settings. */
defineProps<{ to: RouteLocationRaw; label: string }>()
</script>

<template>
  <RouterLink :to="to" class="back">
    <ButtonContent icon="previous" :label="label" />
  </RouterLink>
</template>
