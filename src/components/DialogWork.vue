<script setup lang="ts">
import BookCover from './BookCover.vue'

/** The copy a dialog is about; what else to say about it goes in the slot. */
defineProps<{ copy: { title: string; authors: string[]; fallbackCoverColor: string } }>()
</script>

<template>
  <div class="work">
    <BookCover :title="copy.title" :color="copy.fallbackCoverColor" />
    <div>
      <p class="title">{{ copy.title }}</p>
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
  border-bottom: 1px solid var(--color-accent);
}

.title {
  font-size: 1.4rem;
  font-weight: 700;
}
</style>
