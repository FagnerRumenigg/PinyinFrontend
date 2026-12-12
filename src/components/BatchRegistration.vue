<script setup lang="ts">
import { onMounted } from 'vue'

import { applyEdition, volumeProblem, type BatchRow } from '@/composables/batchRows'
import { useBatchRegistration } from '@/composables/useBatchRegistration'
import { useNotice } from '@/composables/useNotice'
import type { PhotoReading } from '@/composables/usePhotoQueue'

const props = defineProps<{ readings: PhotoReading[] }>()
const emit = defineEmits<{
  /** The readings whose books were registered */
  registered: [keys: number[]]
  back: []
}>()

const { notify } = useNotice()
const { rows, selected, canRegister, isSaving, warnAboutRepeated, register } = useBatchRegistration(
  props.readings,
  notify,
)

onMounted(warnAboutRepeated)

const NOTHING = ''

function origin(row: BatchRow): string {
  if (row.isInCatalog) {
    return 'Encontrado no catálogo.'
  }
  return row.read ? `Só o nome lido na foto: «${row.read}».` : 'Sem título: digite o nome do livro.'
}

function chooseEdition(row: BatchRow, event: Event) {
  const isbn = (event.target as HTMLSelectElement).value
  applyEdition(row, row.candidates.find((candidate) => candidate.isbn === isbn) ?? null)
}

async function registerSelected() {
  const keys = await register()
  if (keys.length) {
    emit('registered', keys)
  }
}
</script>

<template>
  <section class="card" aria-labelledby="batch-title">
    <h2 id="batch-title">Cadastro em lote</h2>
    <p class="hint">
      Confira os livros lidos das fotos. Só o que o catálogo confirmou vem marcado; os outros trazem
      apenas o nome lido. Para uma série, informe do primeiro ao último volume.
    </p>

    <p v-if="!rows.length" role="status">Nenhum livro para cadastrar.</p>

    <ul v-else aria-label="Livros lidos">
      <li v-for="(row, index) in rows" :key="row.key" :class="{ saved: row.state === 'saved' }">
        <input
          v-model="row.selected"
          type="checkbox"
          :disabled="isSaving || row.state === 'saved'"
          :aria-label="`Cadastrar o livro ${index + 1}`"
        />
        <div class="about">
          <input
            v-model="row.title"
            :disabled="isSaving || row.state === 'saved'"
            placeholder="Título"
            :aria-label="`Título do livro ${index + 1}`"
            :aria-invalid="row.selected && !row.title.trim()"
          />
          <p class="hint">{{ origin(row) }}</p>

          <select
            v-if="row.candidates.length > 1 && row.state !== 'saved'"
            :value="row.isInCatalog ? row.isbn : NOTHING"
            :disabled="isSaving"
            :aria-label="`Edição do livro ${index + 1}`"
            @change="chooseEdition(row, $event)"
          >
            <option
              v-for="candidate in row.candidates"
              :key="candidate.isbn"
              :value="candidate.isbn"
            >
              {{ candidate.title }} — {{ candidate.authors.join(', ') || 'autor desconhecido' }}
            </option>
            <option :value="NOTHING">Usar só o nome lido</option>
          </select>

          <div class="volumes">
            <label>
              Volume
              <input
                v-model="row.volumeFrom"
                inputmode="numeric"
                :disabled="isSaving || row.state === 'saved'"
                :aria-label="`Primeiro volume do livro ${index + 1}`"
              />
            </label>
            <label>
              até
              <input
                v-model="row.volumeTo"
                inputmode="numeric"
                :disabled="isSaving || row.state === 'saved'"
                :aria-label="`Último volume do livro ${index + 1}`"
              />
            </label>
          </div>

          <p v-if="volumeProblem(row)" class="error">{{ volumeProblem(row) }}</p>
          <p v-if="row.warning" class="warning">{{ row.warning }}</p>
          <p v-if="row.problem" class="error">{{ row.problem }}</p>
          <p v-if="row.state === 'saved'" class="done">Cadastrado.</p>
        </div>
      </li>
    </ul>

    <div class="form-actions">
      <button type="button" class="button" :disabled="isSaving" @click="emit('back')">
        Voltar às fotos
      </button>
      <button
        type="button"
        class="button primary"
        :disabled="!canRegister"
        @click="registerSelected"
      >
        {{ isSaving ? 'Cadastrando…' : `Cadastrar ${selected.length} selecionados` }}
      </button>
    </div>
  </section>
</template>

<style scoped>
ul {
  margin-top: 16px;
  list-style: none;
}

li {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 12px 0;
  border-top: 1px solid var(--color-accent);
}

li.saved {
  opacity: 0.6;
}

li > input[type='checkbox'] {
  flex: none;
  margin-top: 12px;
}

.about {
  display: grid;
  flex: 1;
  gap: 8px;
  min-width: 0;
}

.volumes {
  display: flex;
  gap: 16px;
}

.volumes label {
  display: flex;
  align-items: center;
  gap: 8px;
}

.volumes input {
  width: 5em;
}

.warning,
.done {
  font-weight: 600;
}
</style>
