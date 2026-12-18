<script setup lang="ts" generic="Value extends string">
import { isAnimated } from '@/composables/animations'
import { clearOpening } from '@/composables/bookOpening'
import { withTransition } from '@/composables/motion'

import type { IconName } from './AppIcon.vue'
import ButtonContent from './ButtonContent.vue'

/** A named track of choices, of which one is chosen. It does not look like the action buttons. */
const chosen = defineModel<Value>({ required: true })
defineProps<{ label: string; options: { value: Value; label: string; icon: IconName }[] }>()

function choose(value: Value) {
  if (value === chosen.value) {
    return
  }
  // The book opened last is not opening now, only changing its looks
  clearOpening()
  if (isAnimated('screens')) {
    withTransition(() => (chosen.value = value))
  } else {
    chosen.value = value
  }
}
</script>

<template>
  <div class="options">
    <span class="name" aria-hidden="true">{{ label }}</span>
    <div class="choices" role="group" :aria-label="label">
      <button
        v-for="option in options"
        :key="option.value"
        type="button"
        class="choice"
        :aria-pressed="chosen === option.value"
        @click="choose(option.value)"
      >
        <ButtonContent :icon="option.icon" :label="option.label" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.options {
  display: flex;
  align-items: center;
  gap: 10px;
}

.name {
  color: var(--color-text-muted);
  font-size: var(--text-small);
  font-weight: 700;
}

.choices {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 4px;
  border-radius: var(--radius-control);
  background: color-mix(in srgb, var(--color-text) 10%, transparent);
}

.choice {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 16px;
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  cursor: pointer;
}

.choice[aria-pressed='false']:hover {
  background: color-mix(in srgb, var(--color-text) 8%, transparent);
}

.choice:active {
  scale: 0.97;
}

/* The chosen one is raised, bold and underlined: not told apart by color alone */
.choice[aria-pressed='true'] {
  background: var(--color-choice);
  box-shadow:
    inset 0 -2px 0 var(--color-choice-mark),
    0 1px 4px rgb(0 0 0 / 28%);
  color: var(--color-choice-text);
  font-weight: 700;
}

@media (prefers-reduced-motion: no-preference) {
  .choice {
    transition:
      scale 160ms var(--ease-out),
      background-color 150ms ease;
  }
}
</style>
