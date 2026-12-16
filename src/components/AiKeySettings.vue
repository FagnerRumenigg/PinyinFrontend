<script setup lang="ts">
import { ref } from 'vue'

import { getAiKeyStatus, removeAiKey, saveAiKey } from '@/api/aiKeyApi'
import { useLoaded } from '@/composables/useLoaded'
import { useNotice } from '@/composables/useNotice'
import { useSubmission } from '@/composables/useSubmission'

import FormStatus from './FormStatus.vue'
import LoadFailure from './LoadFailure.vue'

const { notify } = useNotice()
const { value: status, errorMessage: loadError, load } = useLoaded(getAiKeyStatus)
const { isSaving, errorMessage, fieldErrors, submit } = useSubmission(saveAiKey)
const key = ref('')

async function save() {
  const saved = await submit(key.value)
  if (saved) {
    status.value = saved
    key.value = ''
    notify('A chave foi guardada neste computador.')
  }
}

const { submit: remove, errorMessage: removeError } = useSubmission(async () => {
  await removeAiKey()
  return { configured: false }
})

async function forget() {
  const removed = await remove(undefined)
  if (removed) {
    status.value = removed
    notify('A chave foi apagada.')
  }
}

load()
</script>

<template>
  <section class="card">
    <fieldset>
      <legend>Chave de IA</legend>
      <p class="subtitle">
        Opcional. Com ela, o programa lê a foto de um livro num clique, sem passar pelo chat, usando
        o Claude, da Anthropic. A chave fica só neste computador, nunca é mostrada de novo e a foto
        é a única coisa enviada.
      </p>
      <LoadFailure v-if="loadError" :message="loadError" @retry="load" />
      <p v-else-if="!status" role="status">Carregando…</p>
      <template v-else>
        <FormStatus :message="errorMessage ?? removeError" />
        <p class="state" role="status">
          {{ status.configured ? 'Há uma chave guardada.' : 'Nenhuma chave guardada.' }}
        </p>
        <form class="key" novalidate @submit.prevent="save">
          <label for="ai-key">{{ status.configured ? 'Trocar a chave' : 'Chave da API' }}</label>
          <div class="bar">
            <input
              id="ai-key"
              v-model="key"
              type="password"
              autocomplete="off"
              maxlength="300"
              :aria-invalid="!!fieldErrors.apiKey"
            />
            <button type="submit" class="button primary" :disabled="isSaving || !key.trim()">
              Guardar chave
            </button>
          </div>
          <p v-if="fieldErrors.apiKey" class="error" role="alert">{{ fieldErrors.apiKey }}</p>
        </form>
        <button v-if="status.configured" type="button" class="button" @click="forget">
          Apagar a chave
        </button>
      </template>
    </fieldset>
  </section>
</template>

<style scoped>
fieldset {
  border: 0;
}

legend {
  font-size: var(--text-title);
  font-weight: 700;
}

.state {
  margin-top: 12px;
}

.key {
  margin: 12px 0 16px;
}

label {
  display: block;
  margin-bottom: 8px;
  font-weight: 700;
}

.bar {
  display: flex;
  gap: 14px;
}

input {
  flex: 1;
  min-width: 0;
  padding: 10px 14px;
  border: 1px solid var(--color-text-muted);
  border-radius: 8px;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
}

.error {
  color: var(--color-error);
}
</style>
