<script setup lang="ts">
import { computed } from 'vue'

import { useUpdates } from '@/composables/useUpdates'

import UpdateNotice from './UpdateNotice.vue'

const updates = useUpdates()
const snapshot = computed(() => updates?.snapshot.value)

const isBusy = computed(() =>
  ['checking', 'downloading', 'ready'].includes(snapshot.value?.state.status ?? ''),
)
</script>

<template>
  <section v-if="updates && snapshot?.isSupported" class="card" aria-labelledby="updates-title">
    <h2 id="updates-title">Atualizações</h2>
    <p class="subtitle">Você está na versão {{ snapshot.version }}.</p>
    <button type="button" class="button check" :disabled="isBusy" @click="updates.check()">
      Procurar atualizações
    </button>
    <UpdateNotice
      :state="snapshot.state"
      @download="updates.download()"
      @install="updates.install()"
      :can-postpone="false"
    />
  </section>
</template>

<style scoped>
h2 {
  font-size: var(--text-title);
}

.check {
  display: flex;
  margin: 18px 0;
}
</style>
