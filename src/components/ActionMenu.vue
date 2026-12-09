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
  background: var(--color-surface);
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
  border: 1px solid var(--color-accent);
  border-radius: 10px;
  background: var(--color-surface);
  box-shadow: 0 8px 18px rgb(0 0 0 / 25%);
}

.actions :slotted(button) {
  padding: 10px 14px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.actions :slotted(button:hover) {
  background: var(--color-background);
}
</style>
