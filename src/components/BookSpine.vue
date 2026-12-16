<script setup lang="ts">
import { textColorOn } from '@/composables/toneColor'
import type { CopySummary } from '@/types/copy'

/** The spine of a book, drawn with its color and title; its length tells the kind of work. */
defineProps<{ copy: CopySummary; lying?: boolean }>()
</script>

<template>
  <span
    class="spine"
    :class="[`kind-${(copy.type ?? 'BOOK').toLowerCase()}`, { lying }]"
    :style="{
      backgroundColor: copy.fallbackCoverColor,
      color: textColorOn(copy.fallbackCoverColor),
    }"
  >
    <span v-if="copy.lent" class="ribbon" />
    <span class="title">{{ copy.title }}</span>
    <span v-if="copy.editionName" class="edition">{{ copy.editionName }}</span>
    <span v-if="copy.volume" class="volume">{{ copy.volume }}</span>
  </span>
</template>

<style scoped>
.spine {
  --height: calc(var(--cover-width) * 1.5);

  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  box-sizing: border-box;
  width: 46px;
  padding: 14px 4px 10px;
  border-top: 3px solid #d9b45c;
  border-bottom: 3px solid #d9b45c;
  border-radius: 4px;
  box-shadow:
    inset 6px 0 10px rgb(255 255 255 / 8%),
    inset -8px 0 12px rgb(0 0 0 / 35%);
  color: #fdf6e3;
  overflow: hidden;
}

.kind-comic {
  height: var(--height);
}

.kind-book {
  height: calc(var(--height) * 0.9);
}

.kind-manga {
  height: calc(var(--height) * 0.8);
}

.title {
  min-height: 0;
  overflow: hidden;
  writing-mode: vertical-rl;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: var(--text-body);
}

/* Under the name, in the gold of the bands; it gives way before the name does */
.edition {
  flex: 0 3 auto;
  min-height: 0;
  max-height: 45%;
  overflow: hidden;
  color: #d9b45c;
  writing-mode: vertical-rl;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: var(--text-small);
  font-weight: 700;
  /* Readable over the light tones too */
  text-shadow: 0 0 3px rgb(0 0 0 / 80%);
}

.volume {
  flex: none;
  margin-top: auto;
  font-weight: 700;
}

/* Lying in a pile, the length of the spine goes sideways */
.spine.lying {
  flex-direction: row;
  height: var(--lying-height);
  padding: 0 12px;
  border-width: 0 3px;
  border-style: solid;
  border-color: #d9b45c;
  box-shadow:
    inset 0 5px 8px rgb(255 255 255 / 8%),
    inset 0 -7px 10px rgb(0 0 0 / 35%);
}

.spine.lying.kind-comic {
  width: var(--height);
}

.spine.lying.kind-book {
  width: calc(var(--height) * 0.9);
}

.spine.lying.kind-manga {
  width: calc(var(--height) * 0.8);
}

.lying .title {
  writing-mode: horizontal-tb;
}

.lying .edition {
  max-width: 45%;
  writing-mode: horizontal-tb;
}

.lying .volume {
  margin-top: 0;
  margin-left: auto;
}

.lying .ribbon {
  right: 34px;
  height: 18px;
}

/* A bookmark hanging from the top marks a lent book */
.ribbon {
  position: absolute;
  top: 0;
  right: 5px;
  width: 9px;
  height: 26px;
  background: #e8b84a;
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 75%, 0 100%);
}
</style>
