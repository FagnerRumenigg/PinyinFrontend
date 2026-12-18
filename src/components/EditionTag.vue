<script setup lang="ts">
/** The edition the publisher released the book in, set apart wherever the book appears. */
defineProps<{ name?: string | null }>()
</script>

<template>
  <span v-if="name" class="edition-tag">{{ name }}</span>
</template>

<style scoped>
.edition-tag {
  display: inline-block;
  max-width: 100%;
  padding: 0 10px;
  overflow: hidden;
  border: 1px solid #d9b45c;
  border-radius: var(--radius-control);
  background: #fdf6e3;
  color: #6d1f14;
  font-size: var(--text-small);
  font-weight: 700;
  white-space: nowrap;
  text-overflow: ellipsis;
  vertical-align: middle;
}
</style>
