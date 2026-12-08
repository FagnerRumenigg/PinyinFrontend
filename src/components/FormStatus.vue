<script setup lang="ts">
import ErrorNotice from './ErrorNotice.vue'

// Why the copy could not be saved, when the reason is not tied to a field
defineProps<{ message: string | null }>()
</script>

<template>
  <ErrorNotice v-if="message" class="failure">
    <p><strong>Não foi possível salvar.</strong> O que você preencheu continua aqui.</p>
    <p>{{ message }}</p>
  </ErrorNotice>
</template>

<style scoped>
.failure {
  margin-bottom: 20px;
}
</style>
