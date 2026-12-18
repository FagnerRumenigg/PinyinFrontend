<script setup lang="ts">
import { watch } from 'vue'
import { useRoute } from 'vue-router'

import { useNotice } from '@/composables/useNotice'

const { message, dismiss } = useNotice()
const route = useRoute()

// The confirmation belongs to the screen where it appeared
watch(() => route.name, dismiss)
</script>

<template>
  <div class="notice" :class="{ shown: message }">
    <p role="status">{{ message }}</p>
    <button v-if="message" type="button" class="button" @click="dismiss">Ok</button>
  </div>
</template>

<style scoped>
.shown {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  margin-top: 18px;
  padding: 10px 18px;
  border-left: 5px solid var(--color-choice-mark);
  border-radius: var(--radius-surface);
  background: var(--color-masthead);
  box-shadow: var(--shadow);
  color: var(--color-masthead-text);
}
</style>
