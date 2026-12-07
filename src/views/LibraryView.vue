<script setup lang="ts">
import { onMounted } from 'vue'

import { useCopies } from '@/composables/useCopies'

// Provisional screen: the approved layout is built in the next tasks
const { copies, isLoading, errorMessage, load } = useCopies()

onMounted(load)
</script>

<template>
  <main>
    <h1>Minha biblioteca</h1>

    <p v-if="isLoading">Carregando…</p>
    <div v-else-if="errorMessage" role="alert">
      <p>{{ errorMessage }}</p>
      <button type="button" @click="load">Tentar novamente</button>
    </div>
    <p v-else-if="copies.length === 0">Seu acervo está vazio.</p>
    <ul v-else>
      <li v-for="copy in copies" :key="copy.id">{{ copy.title }}</li>
    </ul>
  </main>
</template>
