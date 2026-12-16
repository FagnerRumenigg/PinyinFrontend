<script setup lang="ts">
import CopyCover from './CopyCover.vue'
import EditionTag from './EditionTag.vue'

/** The copy a dialog is about; what else to say about it goes in the slot. */
defineProps<{
  copy: {
    id: number
    coverId?: string | null
    title: string
    authors: string[]
    editionName?: string | null
    fallbackCoverColor: string
  }
}>()
</script>

<template>
  <div class="work">
    <CopyCover :copy="copy" />
    <div>
      <p class="title">{{ copy.title }}</p>
      <EditionTag :name="copy.editionName" />
      <p v-if="copy.authors.length">{{ copy.authors.join(' · ') }}</p>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.work {
  --cover-width: 90px;

  display: flex;
  align-items: center;
  gap: 18px;
  margin: 18px 0;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--color-line);
}

.title {
  font-size: var(--text-title);
  font-weight: 700;
}
</style>
