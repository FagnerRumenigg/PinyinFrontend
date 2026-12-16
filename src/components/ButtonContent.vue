<script setup lang="ts">
import AppIcon, { type IconName } from './AppIcon.vue'

/**
 * What goes inside a button: its name or its drawing, as chosen in the settings. The name is read
 * aloud either way, and shows over the drawing.
 */
defineProps<{ icon: IconName; label: string }>()
</script>

<template>
  <span class="button-icon" aria-hidden="true" :title="label"><AppIcon :name="icon" /></span>
  <span class="button-label">{{ label }}</span>
</template>
