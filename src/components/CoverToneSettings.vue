<script setup lang="ts">
import { ref } from 'vue'

import { chooseCoverTones, getCoverTones } from '@/api/coverTonesApi'
import { useLoaded } from '@/composables/useLoaded'
import { useNotice } from '@/composables/useNotice'
import { useSubmission } from '@/composables/useSubmission'

import ApplyTonesDialog from './ApplyTonesDialog.vue'
import FormStatus from './FormStatus.vue'
import LoadFailure from './LoadFailure.vue'
import SavedTones from './SavedTones.vue'
import ToneSwatch from './ToneSwatch.vue'

const { notify } = useNotice()
const { value: tones, errorMessage: loadError, load } = useLoaded(getCoverTones)
const { isSaving, errorMessage, submit } = useSubmission(chooseCoverTones)
const isApplying = ref(false)

async function toggle(color: string) {
  const selected = tones.value!.selected
  const changed = await submit(
    selected.includes(color) ? selected.filter((other) => other !== color) : [...selected, color],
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
            <ToneSwatch
              :color="color"
              :selected="tones.selected"
              :busy="isSaving"
              @toggle="toggle"
            />
          </li>
        </ul>
        <SavedTones :selected="tones.selected" :busy="isSaving" @toggle="toggle" @removed="load" />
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
</style>
