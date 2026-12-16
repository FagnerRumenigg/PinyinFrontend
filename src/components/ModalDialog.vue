<script setup lang="ts">
import { onBeforeUnmount, onMounted, useId, useTemplateRef } from 'vue'

defineProps<{ title: string; subtitle: string }>()
const emit = defineEmits<{ close: [] }>()

const titleId = useId()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
let opener: HTMLElement | null = null

onMounted(() => {
  opener = document.activeElement as HTMLElement | null
  // The test environment has no modal dialogs
  if (dialog.value?.showModal) {
    dialog.value.showModal()
  } else {
    dialog.value?.setAttribute('open', '')
  }
})
// Closing gives the focus back to where it was
onBeforeUnmount(() => opener?.focus())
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
  border: 1px solid var(--color-accent);
  border-radius: 14px;
  background: var(--color-surface);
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
  border: 0;
  background: transparent;
  font-size: var(--text-display);
  line-height: 1;
  cursor: pointer;
}
</style>
