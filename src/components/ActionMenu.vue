<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

/** The "…" button; the actions are the buttons of the slot. */
defineProps<{ label: string }>()

const isOpen = ref(false)
const toggle = useTemplateRef('toggle')

function close() {
  isOpen.value = false
  toggle.value?.focus()
}

function closeWhenLeft(event: FocusEvent) {
  const menu = event.currentTarget as HTMLElement
  if (!menu.contains(event.relatedTarget as Node | null)) {
    isOpen.value = false
  }
}
</script>

<template>
  <div class="menu" @focusout="closeWhenLeft" @keydown.esc.stop.prevent="close">
    <button
      ref="toggle"
      type="button"
      class="button toggle"
      :aria-label="label"
      :aria-expanded="isOpen"
      @click="isOpen = !isOpen"
    >
      …
    </button>
    <!-- Choosing an action closes the menu -->
    <div v-if="isOpen" class="actions" @click="isOpen = false">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.menu {
  position: relative;
}

.toggle {
  padding: 8px 16px;
  font-weight: 700;
}

.actions {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  z-index: 2;
  display: grid;
  min-width: 190px;
  padding: 6px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-surface);
  background: var(--color-surface);
  box-shadow: 0 14px 34px rgb(0 0 0 / 30%);
  /* The menu keeps its own color inside a bookcase, where the text is light */
  color: var(--color-text);
  transform-origin: top right;
}

.actions :slotted(button) {
  padding: 10px 14px;
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.actions :slotted(button:hover) {
  background: color-mix(in srgb, var(--color-text) 8%, transparent);
}

@media (prefers-reduced-motion: no-preference) {
  .actions {
    animation: menu-in 150ms var(--ease-out);
  }
}
</style>
