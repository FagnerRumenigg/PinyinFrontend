<script setup lang="ts">
import AppIcon from './AppIcon.vue'

/** At the side of a row of slides: passes to the one before or after. */
defineProps<{ to: 'previous' | 'next'; label: string; isAtEnd: boolean }>()
</script>

<template>
  <!-- Still reachable at the end of the row, so that the focus does not vanish on the last press -->
  <button type="button" class="arrow" :aria-label="label" :title="label" :aria-disabled="isAtEnd">
    <AppIcon :name="to" />
  </button>
</template>

<style scoped>
/* Follows the page down a tall bookcase */
.arrow {
  position: sticky;
  top: 45vh;
  display: grid;
  place-items: center;
  align-self: start;
  flex: none;
  width: 36px;
  height: 36px;
  margin-top: 90px;
  padding: 0;
  border: 1px solid var(--color-line);
  border-radius: 50%;
  background: var(--color-surface);
  box-shadow: var(--shadow);
  cursor: pointer;
}

.arrow:not([aria-disabled='true']):hover {
  filter: brightness(1.08);
}

.arrow:not([aria-disabled='true']):active {
  scale: 0.95;
}

.arrow[aria-disabled='true'] {
  cursor: default;
  opacity: 0.35;
}
</style>
