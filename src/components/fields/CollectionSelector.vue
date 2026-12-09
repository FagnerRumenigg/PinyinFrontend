<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import { listCollections } from '@/api/collectionsApi'
import { useLoaded } from '@/composables/useLoaded'

/** Chooses any number of collections; nothing is saved before the copy itself. */
const selected = defineModel<number[]>({ required: true })
defineProps<{ error?: string }>()

const labelId = useId()
const panelId = useId()
const isOpen = ref(false)
const term = ref('')

const { value: collections, errorMessage, load } = useLoaded(() => listCollections())

const matching = computed(() => {
  const searched = plain(term.value.trim())
  return (collections.value ?? []).filter(({ name }) => plain(name).includes(searched))
})
const chosen = computed(() =>
  (collections.value ?? []).filter(({ id }) => selected.value.includes(id)),
)

/** Ignores case and accents. */
function plain(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/** Kept in order, so that marking again does not look like a change. */
function toggle(id: number) {
  const ids = selected.value.includes(id)
    ? selected.value.filter((other) => other !== id)
    : [...selected.value, id]
  selected.value = ids.sort((first, second) => first - second)
}

load()
</script>

<template>
  <div class="selector" role="group" :aria-labelledby="labelId" @keydown.esc="isOpen = false">
    <p :id="labelId" class="label">Coleções <small>(opcional)</small></p>

    <ul v-if="chosen.length" class="tags">
      <li v-for="collection in chosen" :key="collection.id">
        {{ collection.name }}
        <button
          type="button"
          :aria-label="`Retirar ${collection.name}`"
          @click="toggle(collection.id)"
        >
          ×
        </button>
      </li>
    </ul>

    <button
      type="button"
      class="opener"
      :aria-expanded="isOpen"
      :aria-controls="panelId"
      @click="isOpen = !isOpen"
    >
      Selecionar coleções
      <span aria-hidden="true">{{ isOpen ? '▴' : '▾' }}</span>
    </button>

    <div v-show="isOpen" :id="panelId" class="panel">
      <template v-if="errorMessage">
        <p class="error">{{ errorMessage }}</p>
        <button type="button" class="button" @click="load">Tentar novamente</button>
      </template>
      <p v-else-if="!collections">Carregando…</p>
      <p v-else-if="!collections.length">Você ainda não criou nenhuma coleção.</p>
      <template v-else>
        <input
          v-model="term"
          type="search"
          aria-label="Pesquisar coleções"
          placeholder="Pesquisar coleções"
          @keydown.enter.prevent
        />
        <ul>
          <li v-for="collection in matching" :key="collection.id">
            <label>
              <input
                type="checkbox"
                :checked="selected.includes(collection.id)"
                @change="toggle(collection.id)"
              />
              {{ collection.name }}
            </label>
          </li>
        </ul>
        <p v-if="!matching.length">Nenhuma coleção encontrada.</p>
      </template>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-else class="hint">Você também pode organizar depois.</p>
  </div>
</template>

<style scoped>
.selector {
  display: grid;
  gap: 8px;
  overflow-wrap: anywhere;
}

.label {
  font-weight: 700;
}

.label small {
  color: var(--color-text-muted);
  font-size: 0.9rem;
  font-style: italic;
  font-weight: 400;
}

ul {
  list-style: none;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tags li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 6px 2px 14px;
  border: 1px solid var(--color-accent);
  border-radius: 999px;
}

.tags button {
  padding: 0 6px;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.opener {
  display: flex;
  justify-content: space-between;
  padding: 11px 14px;
  border: 1px solid var(--color-text-muted);
  border-radius: 8px;
  background: var(--color-surface);
  cursor: pointer;
}

.panel {
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--color-accent);
  border-radius: 8px;
}

.panel input[type='search'] {
  width: 100%;
  padding: 9px 12px;
  border: 1px solid var(--color-text-muted);
  border-radius: 8px;
  background: var(--color-surface);
}

.panel ul {
  max-height: 220px;
  overflow-y: auto;
}

.panel label {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 4px;
  cursor: pointer;
}

.panel input[type='checkbox'] {
  width: 18px;
  height: 18px;
  accent-color: var(--color-primary);
}
</style>
