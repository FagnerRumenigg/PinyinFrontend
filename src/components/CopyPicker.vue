<script setup lang="ts">
import { computed } from 'vue'

import { copyCountLabel } from '@/composables/collectionLabels'
import { volumeLabel } from '@/composables/copyDetails'
import type { CopyListItem } from '@/types/copy'

import CopyCover from './CopyCover.vue'
import EditionTag from './EditionTag.vue'

/** Copies with checkboxes; the selection survives pages and searches that hide what was marked. */
const selected = defineModel<number[]>({ required: true })
const props = defineProps<{
  copies: CopyListItem[]
  /** The ones that cannot be marked, with what says why */
  taken?: { label: string; has: (copy: CopyListItem) => boolean }
}>()

const rows = computed(() =>
  props.copies.map((copy) => ({ copy, isTaken: props.taken?.has(copy) ?? false })),
)
</script>

<template>
  <ul v-if="rows.length" class="copies" :aria-label="copyCountLabel(rows.length)">
    <li v-for="{ copy, isTaken } in rows" :key="copy.id">
      <label :class="{ taken: isTaken, marked: selected.includes(copy.id) }">
        <input v-if="isTaken" type="checkbox" checked disabled />
        <input v-else v-model="selected" type="checkbox" :value="copy.id" />
        <CopyCover :copy="copy" aria-hidden="true" />
        <span class="work">
          <span class="title">{{ copy.title }}</span>
          <EditionTag :name="copy.editionName" />
          <span v-if="copy.volume" class="volume">{{ volumeLabel(copy.volume) }}</span>
          <span v-if="copy.authors.length" class="authors">{{ copy.authors.join(' · ') }}</span>
        </span>
        <span v-if="isTaken" class="tag">{{ taken?.label }}</span>
        <span v-if="copy.lent" class="tag">Emprestado</span>
      </label>
    </li>
  </ul>
</template>

<style scoped>
.copies {
  --cover-width: 48px;

  border: 1px solid var(--color-line);
  border-radius: 12px;
  background: var(--color-surface);
  list-style: none;
  overflow: hidden;
}

li + li {
  border-top: 1px solid var(--color-line);
}

label {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 10px 20px;
  cursor: pointer;
}

label.marked {
  background: var(--color-background);
}

label.taken {
  color: var(--color-text-muted);
  cursor: default;
}

input {
  flex: none;
  width: 22px;
  height: 22px;
  accent-color: var(--color-primary);
}

.work {
  display: grid;
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.title {
  font-size: var(--text-large);
  font-weight: 700;
}

.authors {
  font-style: italic;
}

.tag {
  flex: none;
  padding: 2px 14px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-control);
}
</style>
