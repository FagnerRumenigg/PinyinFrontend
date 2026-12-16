<script setup lang="ts">
import { useTemplateRef } from 'vue'

import { isIsbn, useCatalogSearch } from '@/composables/useCatalogSearch'
import type { CatalogEdition } from '@/types/catalog'

import AppIcon from './AppIcon.vue'
import CatalogEditionList from './CatalogEditionList.vue'

const emit = defineEmits<{
  select: [edition: CatalogEdition]
  /** The person prefers to type; what was searched goes along */
  manual: [typed: { title?: string; isbn?: string }]
}>()

const { term, searched, results, isSearching, hasFailed, termError, search } = useCatalogSearch()
const input = useTemplateRef('input')

function typeInstead() {
  if (!searched.value) {
    emit('manual', {})
  } else {
    emit('manual', isIsbn(searched.value) ? { isbn: searched.value } : { title: searched.value })
  }
}

function searchOther() {
  term.value = ''
  results.value = null
  input.value?.focus()
}
</script>

<template>
  <div class="card">
    <form role="search" novalidate @submit.prevent="search">
      <label for="catalog-term">Buscar por título ou ISBN</label>
      <div class="bar">
        <input
          id="catalog-term"
          ref="input"
          v-model="term"
          type="search"
          maxlength="200"
          :aria-invalid="!!termError"
        />
        <button type="submit" class="button primary" :disabled="isSearching">Buscar</button>
      </div>
      <p v-if="termError" class="error" role="alert">{{ termError }}</p>
      <p v-else class="hint">A busca usa a internet. O cadastro manual funciona sem conexão.</p>
    </form>

    <p v-if="isSearching" class="state" role="status">Buscando no catálogo…</p>

    <div v-else-if="hasFailed" class="state" role="alert">
      <h2>Catálogo indisponível</h2>
      <p>
        Não foi possível consultar o catálogo online. Verifique sua internet. O cadastro manual
        funciona sem conexão.
      </p>
      <div class="actions">
        <button type="button" class="button" @click="search">Tentar novamente</button>
        <button type="button" class="button primary" @click="typeInstead">
          Cadastrar manualmente
        </button>
      </div>
    </div>

    <div v-else-if="results && !results.length" class="state">
      <AppIcon name="book" />
      <h2>Nada encontrado no catálogo</h2>
      <p>
        Nenhuma edição corresponde a “{{ searched }}”. Tente outro título ou ISBN, ou preencha os
        dados você mesmo.
      </p>
      <div class="actions">
        <button type="button" class="button" @click="searchOther">Buscar outro termo</button>
        <button type="button" class="button primary" @click="typeInstead">
          Cadastrar manualmente
        </button>
      </div>
    </div>

    <template v-else-if="results">
      <h2 class="count" role="status">
        {{ results.length === 1 ? '1 resultado' : `${results.length} resultados` }} para “{{
          searched
        }}”
      </h2>
      <p class="hint">Dados do catálogo online · Confira a edição antes de continuar</p>

      <CatalogEditionList :editions="results" @select="emit('select', $event)" />

      <p class="missing">
        Não encontrou a edição que procura?
        <button type="button" class="link" @click="typeInstead">Cadastrar manualmente</button>
      </p>
    </template>
  </div>
</template>

<style scoped>
label {
  display: block;
  margin-bottom: 8px;
  font-size: var(--text-large);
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

.state {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 36px 0 10px;
  text-align: center;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 14px;
}

.count {
  margin-top: 20px;
  font-size: var(--text-large);
}

.missing {
  padding-top: 14px;
  border-top: 1px solid var(--color-accent);
  text-align: center;
}

.link {
  border: 0;
  background: none;
  color: var(--color-text);
  font: inherit;
  font-weight: 700;
  text-decoration: underline;
  cursor: pointer;
}
</style>
