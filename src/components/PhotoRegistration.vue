<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'

import { ApiError } from '@/api/ApiError'
import { readBookPhoto } from '@/api/bookPhotoApi'
import { draftFromReading, type CopyDraft } from '@/composables/copyDraft'
import { openPhotoForReading, PHOTO_ACCEPT } from '@/composables/photo'
import type { BookPhotoReading, CatalogEdition } from '@/types/catalog'

import AppIcon from './AppIcon.vue'
import CatalogEditionList from './CatalogEditionList.vue'

const emit = defineEmits<{
  select: [edition: CatalogEdition]
  /** The person prefers the form: what was read goes along */
  manual: [typed: Partial<CopyDraft>]
}>()

// The service refuses a missing or rejected key with this status
const KEY_PROBLEM = 409

const input = useTemplateRef('input')
const isReading = ref(false)
const reading = ref<BookPhotoReading | null>(null)
const errorMessage = ref<string | null>(null)
const needsKey = ref(false)

async function choose(event: Event) {
  const field = event.target as HTMLInputElement
  const file = field.files?.[0]
  // Choosing the same file again must be noticed
  field.value = ''
  if (!file || isReading.value) {
    return
  }
  errorMessage.value = null
  needsKey.value = false
  reading.value = null
  isReading.value = true
  try {
    reading.value = await readBookPhoto(await openPhotoForReading(file))
  } catch (error) {
    if (error instanceof ApiError) {
      errorMessage.value = error.message
      needsKey.value = error.status === KEY_PROBLEM
    } else {
      errorMessage.value = (error as Error).message
    }
  } finally {
    isReading.value = false
  }
}

function pickAnother() {
  reading.value = null
  errorMessage.value = null
  input.value?.click()
}

function readSummary(read: BookPhotoReading): string {
  return [read.title, read.authors.join(' · '), read.publisher, read.isbn && `ISBN ${read.isbn}`]
    .filter(Boolean)
    .join(' · ')
}
</script>

<template>
  <div class="card">
    <input
      ref="input"
      class="visually-hidden"
      type="file"
      :accept="PHOTO_ACCEPT"
      tabindex="-1"
      aria-hidden="true"
      @change="choose"
    />

    <p v-if="isReading" class="state" role="status">Lendo a foto…</p>

    <div v-else-if="errorMessage" class="state" role="alert">
      <h2>Não foi possível ler a foto</h2>
      <p>{{ errorMessage }}</p>
      <div class="actions">
        <RouterLink v-if="needsKey" :to="{ name: 'settings' }" class="button primary">
          Ir às Configurações
        </RouterLink>
        <button v-else type="button" class="button primary" @click="pickAnother">
          Escolher outra foto
        </button>
        <button type="button" class="button" @click="emit('manual', {})">
          Cadastrar manualmente
        </button>
      </div>
    </div>

    <template v-else-if="reading">
      <h2 class="count" role="status">O que foi lido na foto</h2>
      <p>{{ readSummary(reading) || 'Não foi possível ler os dados do livro.' }}</p>
      <p v-if="reading.editions.length" class="hint">
        Dados do catálogo online · Confira a edição antes de continuar
      </p>
      <CatalogEditionList
        v-if="reading.editions.length"
        :editions="reading.editions"
        @select="emit('select', $event)"
      />
      <p v-else class="hint">
        O catálogo não achou uma edição. Os dados lidos preenchem o cadastro.
      </p>
      <div class="actions">
        <button
          type="button"
          class="button primary"
          @click="emit('manual', draftFromReading(reading))"
        >
          Usar só o que foi lido
        </button>
        <button type="button" class="button" @click="pickAnother">Escolher outra foto</button>
      </div>
    </template>

    <div v-else class="state">
      <AppIcon name="book" />
      <h2>Cadastrar por foto</h2>
      <p>
        Fotografe a capa do livro, ou o código de barras da contracapa. O programa lê o título e
        procura a edição no catálogo.
      </p>
      <button type="button" class="button primary" @click="input?.click()">Escolher foto</button>
      <p class="hint">
        A foto é enviada ao Claude, da Anthropic, para ser lida: precisa de internet e da chave da
        IA, que você cola em Configurações.
      </p>
    </div>
  </div>
</template>

<style scoped>
.state {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 24px 0 10px;
  text-align: center;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 14px;
  margin-top: 16px;
}

.count {
  font-size: 1.3rem;
}
</style>
