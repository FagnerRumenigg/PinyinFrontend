<script setup lang="ts">
// Why the copy could not be saved, when the reason is not tied to a field
defineProps<{ message: string | null }>()
</script>

<template>
  <p v-if="message" class="error failure" role="alert">
    Não foi possível salvar. {{ message }} O que você preencheu continua aqui.
  </p>
</template>

<style scoped>
.failure {
  margin-bottom: 20px;
}
</style>
