<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { libraryLocation } from '@/router/search'

import ErrorNotice from './ErrorNotice.vue'

defineProps<{ message: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="card failure">
    <ErrorNotice>
      <p>{{ message }}</p>
    </ErrorNotice>
    <div class="actions">
      <RouterLink :to="libraryLocation()" class="button">Voltar à biblioteca</RouterLink>
      <button type="button" class="button primary" @click="$emit('retry')">Tentar novamente</button>
    </div>
  </div>
</template>

<style scoped>
.failure {
  display: grid;
  justify-items: center;
  gap: 16px;
  text-align: center;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 14px;
}
</style>
