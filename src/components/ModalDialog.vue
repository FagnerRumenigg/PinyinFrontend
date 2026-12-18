<script setup lang="ts">
import { useId, useTemplateRef } from 'vue'

import { useModalDialog } from '@/composables/useModalDialog'

defineProps<{ title: string; subtitle: string }>()
const emit = defineEmits<{ close: [] }>()

const titleId = useId()
useModalDialog(useTemplateRef<HTMLDialogElement>('dialog'))
</script>

<template>
  <!-- Escape closes only the dialog, not the screen behind it -->
  <dialog
    ref="dialog"
    :aria-labelledby="titleId"
    @keydown.esc.prevent.stop="emit('close')"
    @cancel.prevent="emit('close')"
  >
    <header>
      <div>
        <h2 :id="titleId">{{ title }}</h2>
        <p class="subtitle">{{ subtitle }}</p>
      </div>
      <button type="button" class="close" aria-label="Fechar" @click="emit('close')">×</button>
    </header>

    <slot />
  </dialog>
</template>

<style scoped>
dialog {
  width: min(640px, 92vw);
  max-height: 92vh;
  margin: auto;
  padding: 28px;
  border: 1px solid var(--color-line);
  /* A band of color on top, like the ribbon of a catalog card */
  border-top: 6px solid var(--color-primary);
  border-radius: var(--radius-surface);
  background: var(--color-surface);
  box-shadow: 0 24px 60px rgb(0 0 0 / 40%);
  color: var(--color-text);
  overflow-wrap: anywhere;
}

dialog::backdrop {
  background: rgb(0 0 0 / 55%);
}

header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 18px;
}

.close {
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  font-size: var(--text-display);
  line-height: 1;
  cursor: pointer;
}

.close:hover {
  background: color-mix(in srgb, var(--color-text) 8%, transparent);
}
</style>
