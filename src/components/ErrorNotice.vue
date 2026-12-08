<script setup lang="ts">
import AppIcon from './AppIcon.vue'
</script>

<template>
  <div class="notice">
    <AppIcon name="warning" />
    <div role="alert">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.notice {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  border: 2px solid var(--color-error);
  border-radius: 10px;
  color: var(--color-error);
  text-align: left;
}
</style>
