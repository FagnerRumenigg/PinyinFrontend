<script setup lang="ts">
import { computed, useTemplateRef, watch, ref } from 'vue'

import type { CopyDraft } from '@/composables/copyDraft'
import type { FieldErrors } from '@/composables/useCopyRegistration'

// Fields of a copy, shared by registration and edition; the buttons belong to each screen
const draft = defineModel<CopyDraft>({ required: true })
const props = defineProps<{ errors: FieldErrors }>()

const titleInput = useTemplateRef<HTMLInputElement>('titleInput')
// Starts open when a field inside it already comes filled
const isDetailsOpen = ref(draft.value.isbn !== '')
const today = computed(() => new Date().toLocaleDateString('en-CA'))

// An error inside the collapsed section must be visible
watch(
  () => props.errors,
  (errors) => {
    if (Object.keys(errors).some((field) => field !== 'title')) {
      isDetailsOpen.value = true
    }
  },
)

defineExpose({ focusTitle: () => titleInput.value?.focus() })
</script>

<template>
  <div class="fields">
    <div class="field">
      <label for="title">Título <span aria-hidden="true">*</span></label>
      <input
        id="title"
        ref="titleInput"
        v-model="draft.title"
        placeholder="Qual livro você quer adicionar?"
        required
        :aria-invalid="!!errors.title"
      />
      <p v-if="errors.title" class="error">{{ errors.title }}</p>
      <p v-else class="hint">Este é o único campo obrigatório.</p>
    </div>

    <details
      :open="isDetailsOpen"
      @toggle="isDetailsOpen = ($event.target as HTMLDetailsElement).open"
    >
      <summary>
        Mais informações
        <small>Autor, edição, série, volume e outros detalhes opcionais</small>
      </summary>

      <div class="grid">
        <div class="field wide">
          <label for="authors">Autor(es)</label>
          <input id="authors" v-model="draft.authors" :aria-invalid="!!errors.authors" />
          <p v-if="errors.authors" class="error">{{ errors.authors }}</p>
          <p v-else class="hint">Separe vários autores com ponto e vírgula.</p>
        </div>

        <div class="field">
          <label for="type">Tipo</label>
          <select id="type" v-model="draft.type">
            <option value="">Não informado</option>
            <option value="BOOK">Livro</option>
            <option value="COMIC">HQ</option>
            <option value="MANGA">Mangá</option>
          </select>
          <p v-if="errors.type" class="error">{{ errors.type }}</p>
        </div>

        <div class="field">
          <label for="publisher">Editora</label>
          <input id="publisher" v-model="draft.publisher" />
        </div>

        <div class="field">
          <label for="language">Idioma</label>
          <input id="language" v-model="draft.language" />
        </div>

        <div class="field">
          <label for="format">Formato</label>
          <input id="format" v-model="draft.format" />
        </div>

        <div class="field">
          <label for="isbn">ISBN</label>
          <input id="isbn" v-model="draft.isbn" :aria-invalid="!!errors.isbn" />
          <p v-if="errors.isbn" class="error">{{ errors.isbn }}</p>
        </div>

        <div class="field">
          <label for="series">Série</label>
          <input id="series" v-model="draft.series" />
        </div>

        <div class="field">
          <label for="volumeKind">Volume</label>
          <select id="volumeKind" v-model="draft.volumeKind">
            <option value="unknown">Não informado</option>
            <option value="single">Único</option>
            <option value="numbered">Numerado</option>
          </select>
          <p v-if="errors.volume && draft.volumeKind !== 'numbered'" class="error">
            {{ errors.volume }}
          </p>
        </div>

        <div v-if="draft.volumeKind === 'numbered'" class="field">
          <label for="volumeNumber">Número</label>
          <input
            id="volumeNumber"
            v-model="draft.volumeNumber"
            inputmode="numeric"
            :aria-invalid="!!errors.volume"
          />
          <p v-if="errors.volume" class="error">{{ errors.volume }}</p>
        </div>

        <div class="field">
          <label for="acquiredOn">Data de aquisição</label>
          <input
            id="acquiredOn"
            v-model="draft.acquiredOn"
            type="date"
            :max="today"
            :aria-invalid="!!errors.acquiredOn"
          />
          <p v-if="errors.acquiredOn" class="error">{{ errors.acquiredOn }}</p>
        </div>

        <div class="field wide">
          <label for="notes">Observações</label>
          <textarea id="notes" v-model="draft.notes" rows="3" />
        </div>
      </div>
    </details>
  </div>
</template>

<style scoped>
.fields {
  display: grid;
  gap: 24px;
}

details {
  padding: 16px 20px;
  border: 1px solid var(--color-text-muted);
  border-radius: 10px;
}

summary {
  font-size: 1.2rem;
  font-weight: 700;
  cursor: pointer;
}

summary small {
  display: block;
  color: var(--color-text-muted);
  font-size: 0.9rem;
  font-weight: 400;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 18px;
  align-items: start;
  margin-top: 20px;
}

.wide {
  grid-column: 1 / -1;
}
</style>
