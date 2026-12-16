<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { typedAuthor } from '@/composables/copyDraft'
import { findNewAuthors } from '@/composables/findNewAuthors'
import type { FieldErrors } from '@/composables/useSubmission'
import type { WishDraft } from '@/composables/wishDraft'
import { EDITION_OPTIONS } from '@/composables/wishLabels'

import ButtonContent from './ButtonContent.vue'
import FormStatus from './FormStatus.vue'
import SuggestionInput from './fields/SuggestionInput.vue'

const draft = defineModel<WishDraft>({ required: true })
defineProps<{
  errors: FieldErrors
  errorMessage: string | null
  isSaving: boolean
  saveLabel: string
}>()
defineEmits<{ save: [] }>()
</script>

<template>
  <form class="card" novalidate @submit.prevent="$emit('save')">
    <FormStatus :message="errorMessage" />

    <fieldset class="plain" :disabled="isSaving">
      <div class="catalog">
        <button type="button" class="button" title="Em breve" disabled>
          <ButtonContent icon="search" label="Buscar no catálogo" />
        </button>
        <p class="hint">Em breve: use a busca para preencher os dados.</p>
      </div>

      <div class="fields">
        <div class="field">
          <label for="wish-title">Título <span aria-hidden="true">*</span></label>
          <input
            id="wish-title"
            v-model="draft.title"
            placeholder="Qual livro você quer comprar?"
            required
            :aria-invalid="!!errors.title"
          />
          <p v-if="errors.title" class="error">{{ errors.title }}</p>
          <p v-else class="hint">Este é o único campo obrigatório.</p>
        </div>

        <div class="field">
          <label for="wish-authors">Autor(es) (opcional)</label>
          <SuggestionInput
            id="wish-authors"
            v-model="draft.authors"
            :find="(query: string) => findNewAuthors(draft.authors, query)"
            :split="typedAuthor"
            placeholder="Nome do autor ou autores"
            :aria-invalid="!!errors.authors"
          />
          <p v-if="errors.authors" class="error">{{ errors.authors }}</p>
          <p v-else class="hint">Separe vários autores com ponto e vírgula.</p>
        </div>

        <div class="field">
          <label for="wish-edition">Edição desejada (opcional)</label>
          <select id="wish-edition" v-model="draft.desiredEdition">
            <option value="">Ainda não escolhi uma edição</option>
            <option v-for="option in EDITION_OPTIONS" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
          <p class="hint">Você pode desejar a obra sem definir uma edição específica.</p>
        </div>

        <div class="field">
          <label for="wish-link">Link de compra (opcional)</label>
          <input
            id="wish-link"
            v-model="draft.link"
            type="url"
            placeholder="Cole um link para consultar depois"
            :aria-invalid="!!errors.link"
          />
          <p v-if="errors.link" class="error">{{ errors.link }}</p>
        </div>

        <div class="field">
          <label for="wish-note">Observação (opcional)</label>
          <textarea
            id="wish-note"
            v-model="draft.note"
            rows="3"
            placeholder="Ex.: quero a edição ilustrada ou estou procurando um volume específico"
          />
        </div>
      </div>

      <div class="form-actions">
        <p class="hint outside">Este desejo não será incluído no acervo.</p>
        <RouterLink :to="{ name: 'wishes' }" class="button">Cancelar</RouterLink>
        <button type="submit" class="button primary">
          {{ errorMessage ? 'Tentar novamente' : saveLabel }}
        </button>
      </div>
    </fieldset>
  </form>
</template>

<style scoped>
.catalog {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  align-items: center;
}

.fields {
  display: grid;
  gap: 18px;
  margin-top: 20px;
}

.outside {
  margin-right: auto;
}
</style>
