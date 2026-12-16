<script setup lang="ts">
import { ref } from 'vue'

import { chooseCoverTones, getCoverTones } from '@/api/coverTonesApi'
import { toneName } from '@/composables/toneNames'
import { useLoaded } from '@/composables/useLoaded'
import { useNotice } from '@/composables/useNotice'
import { useSubmission } from '@/composables/useSubmission'

import ApplyTonesDialog from './ApplyTonesDialog.vue'
import FormStatus from './FormStatus.vue'
import LoadFailure from './LoadFailure.vue'

const { notify } = useNotice()
const { value: tones, errorMessage: loadError, load } = useLoaded(getCoverTones)
const { isSaving, errorMessage, submit } = useSubmission(chooseCoverTones)
const isApplying = ref(false)

const isChosen = (color: string) => !!tones.value?.selected.includes(color)
/** At least one tone stays marked. */
const isOnlyOne = (color: string) => isChosen(color) && tones.value?.selected.length === 1

async function toggle(color: string) {
  const selected = tones.value!.selected
  const changed = await submit(
    isChosen(color) ? selected.filter((other) => other !== color) : [...selected, color],
  )
  if (changed) {
    tones.value = changed
  }
}

function applied() {
  isApplying.value = false
  notify('Os livros cadastrados ganharam os novos tons.')
}

load()
</script>

<template>
  <section class="card">
    <fieldset>
      <legend>Tons de capa</legend>
      <p class="subtitle">
        As cores das capas e lombadas sem imagem. Os livros novos sorteiam entre os tons marcados.
      </p>
      <LoadFailure v-if="loadError" :message="loadError" @retry="load" />
      <p v-else-if="!tones" role="status">Carregando…</p>
      <template v-else>
        <FormStatus :message="errorMessage" />
        <ul>
          <li v-for="color in tones.available" :key="color">
            <label :style="{ backgroundColor: color }" :title="toneName(color)">
              <input
                type="checkbox"
                :value="color"
                :checked="isChosen(color)"
                :disabled="isSaving || isOnlyOne(color)"
                @change="toggle(color)"
              />
              <span class="visually-hidden">{{ toneName(color) }}</span>
            </label>
          </li>
        </ul>
        <button type="button" class="button apply" @click="isApplying = true">
          Aplicar nos livros já cadastrados
        </button>
      </template>
    </fieldset>
    <ApplyTonesDialog v-if="isApplying" @close="isApplying = false" @applied="applied" />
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

ul {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin: 20px 0;
  list-style: none;
}

/* Each tone is shown as a little cover, with its mark on it */
label {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  width: 46px;
  height: 66px;
  padding-bottom: 8px;
  border: 1px solid #d9b45c;
  border-radius: 6px;
  cursor: pointer;
}

label:has(:checked) {
  outline: 3px solid var(--color-emphasis);
  outline-offset: 2px;
}

label:has(:focus-visible) {
  outline: 3px solid var(--color-accent);
  outline-offset: 2px;
}

input {
  width: 18px;
  height: 18px;
  accent-color: #d9b45c;
}
</style>
