<script setup lang="ts">
import { computed } from 'vue'

import type { UpdateState } from '@/types/updates'

const props = withDefaults(defineProps<{ state: UpdateState; canPostpone?: boolean }>(), {
  canPostpone: true,
})
const emit = defineEmits<{ download: []; install: []; later: [] }>()

const message = computed(() => {
  const { state } = props
  switch (state.status) {
    case 'checking':
      return 'Procurando atualizações…'
    case 'upToDate':
      return 'Você já está na versão mais recente.'
    case 'checkFailed':
      return 'Não foi possível procurar atualizações. Verifique a internet.'
    case 'available':
      return `Versão ${state.version} disponível.`
    case 'downloading':
      return `Baixando a versão ${state.version}: ${state.percent}%`
    case 'ready':
      return `Versão ${state.version} pronta para instalar.`
    case 'downloadFailed':
      return `Não foi possível baixar a versão ${state.version}.`
    case 'installed':
      return `Atualizado para a versão ${state.version}.`
    default:
      return ''
  }
})

const downloadLabel = computed(() => {
  if (props.state.status === 'available') return 'Atualizar'
  if (props.state.status === 'downloadFailed') return 'Tentar de novo'
  return null
})

const offersLater = computed(
  () => props.canPostpone && ['available', 'ready', 'downloadFailed'].includes(props.state.status),
)
</script>

<template>
  <div class="notice">
    <p role="status">{{ message }}</p>
    <progress
      v-if="state.status === 'downloading'"
      :value="state.percent"
      max="100"
      aria-label="Progresso do download"
    />
    <button v-if="downloadLabel" type="button" class="button primary" @click="emit('download')">
      {{ downloadLabel }}
    </button>
    <button
      v-if="state.status === 'ready'"
      type="button"
      class="button primary"
      @click="emit('install')"
    >
      Reiniciar e instalar
    </button>
    <button v-if="offersLater" type="button" class="button" @click="emit('later')">Depois</button>
    <button
      v-if="canPostpone && state.status === 'installed'"
      type="button"
      class="button"
      @click="emit('later')"
    >
      Ok
    </button>
  </div>
</template>

<style scoped>
.notice {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  align-items: center;
}

progress {
  width: 220px;
  accent-color: var(--color-emphasis);
}
</style>
