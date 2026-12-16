<script setup lang="ts">
import { computed, ref } from 'vue'

import { createCopy } from '@/api/copiesApi'
import { emptyDraft, joinAuthors, toRequest, type CopyDraft } from '@/composables/copyDraft'
import type { BookReadingFields } from '@/types/catalog'

import ListPagination from './ListPagination.vue'

const props = defineProps<{ readings: BookReadingFields[] }>()

const emit = defineEmits<{
  /** The person wants the catalog edition of this one book */
  lookUp: [reading: BookReadingFields]
  /** Every marked book was registered */
  registered: [count: number]
  again: []
}>()

const PAGE_SIZE = 10

/** A book of the list as it is typed, so that a wrong reading can be corrected before saving. */
interface Row {
  id: number
  title: string
  authors: string
  volume: string
  publisher: string
  isbn: string
  isMarked: boolean
}

const rows = ref<Row[]>(
  props.readings.map((reading, index) => ({
    id: index,
    title: reading.title ?? '',
    authors: joinAuthors(reading.authors),
    volume: reading.volume ? String(reading.volume) : '',
    publisher: reading.publisher ?? '',
    isbn: reading.isbn ?? '',
    isMarked: !!reading.title,
  })),
)
const page = ref(1)
const progress = ref<number | null>(null)
const failure = ref<string | null>(null)
let registeredTotal = 0

const totalPages = computed(() => Math.max(1, Math.ceil(rows.value.length / PAGE_SIZE)))
const shownRows = computed(() =>
  rows.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)
const markedRows = computed(() => rows.value.filter(({ isMarked }) => isMarked))
const isRegistering = computed(() => progress.value !== null)

function draftOf(row: Row): CopyDraft {
  const hasVolume = /^[1-9]\d*$/.test(row.volume.trim())
  return {
    ...emptyDraft(),
    title: row.title,
    authors: row.authors,
    publisher: row.publisher,
    isbn: row.isbn,
    volumeKind: hasVolume ? 'numbered' : 'unknown',
    volumeNumber: hasVolume ? row.volume.trim() : '',
  }
}

function readingOf(row: Row): BookReadingFields {
  const request = toRequest(draftOf(row))
  return {
    title: request.title || null,
    authors: request.authors,
    publisher: request.publisher,
    isbn: request.isbn,
    volume: request.volume || null,
  }
}

function markAll(isMarked: boolean) {
  rows.value.forEach((row) => (row.isMarked = isMarked && row.title.trim() !== ''))
}

function lookUp(row: Row) {
  emit('lookUp', readingOf(row))
}

async function registerMarked() {
  if (isRegistering.value) {
    return
  }
  failure.value = null
  const registeredIds = new Set<number>()
  const marked = [...markedRows.value]
  try {
    for (const [index, row] of marked.entries()) {
      progress.value = index + 1
      try {
        await createCopy(toRequest(draftOf(row)))
        registeredIds.add(row.id)
      } catch {
        // The ones that failed stay in the list, marked, to be tried again
      }
    }
  } finally {
    progress.value = null
  }
  registeredTotal += registeredIds.size
  rows.value = rows.value.filter(({ id }) => !registeredIds.has(id))
  page.value = Math.min(page.value, totalPages.value)
  const failed = marked.length - registeredIds.size
  if (failed > 0) {
    failure.value = `Não foi possível cadastrar ${failed} ${failed === 1 ? 'livro' : 'livros'}. ${
      failed === 1 ? 'Ele continua' : 'Eles continuam'
    } na lista; tente de novo.`
    return
  }
  emit('registered', registeredTotal)
}
</script>

<template>
  <div class="list">
    <h2 class="count" role="status">
      {{ rows.length }} {{ rows.length === 1 ? 'livro' : 'livros' }} na lista
    </h2>
    <p class="hint">
      Confira e corrija o que foi lido. Nada é salvo antes de você cadastrar. Para ter a capa e o
      ISBN certos de um livro, use “Procurar edição”.
    </p>

    <p v-if="progress !== null" class="state" role="status">
      Cadastrando {{ progress }} de {{ markedRows.length }}…
    </p>
    <p v-if="failure" class="error" role="alert">{{ failure }}</p>

    <ul v-if="rows.length" class="books">
      <li v-for="(row, index) in shownRows" :key="row.id" class="book">
        <label class="mark">
          <input
            v-model="row.isMarked"
            type="checkbox"
            :disabled="isRegistering || !row.title.trim()"
          />
          <span class="visually-hidden">
            Cadastrar o livro {{ (page - 1) * PAGE_SIZE + index + 1 }}
          </span>
        </label>
        <input
          v-model="row.title"
          class="title"
          type="text"
          maxlength="200"
          placeholder="Título"
          :aria-label="`Título do livro ${(page - 1) * PAGE_SIZE + index + 1}`"
          :disabled="isRegistering"
        />
        <input
          v-model="row.authors"
          class="authors"
          type="text"
          placeholder="Autores, separados por ;"
          :aria-label="`Autores do livro ${(page - 1) * PAGE_SIZE + index + 1}`"
          :disabled="isRegistering"
        />
        <input
          v-model="row.volume"
          class="volume"
          type="text"
          inputmode="numeric"
          placeholder="Vol."
          :aria-label="`Volume do livro ${(page - 1) * PAGE_SIZE + index + 1}`"
          :disabled="isRegistering"
        />
        <button
          type="button"
          class="button"
          :disabled="isRegistering || !row.title.trim()"
          @click="lookUp(row)"
        >
          Procurar edição
        </button>
      </li>
    </ul>
    <p v-else class="hint">Todos os livros da lista foram cadastrados.</p>

    <ListPagination
      v-if="rows.length > PAGE_SIZE"
      :page="page"
      :total-pages="totalPages"
      :page-size="PAGE_SIZE"
      :total="rows.length"
      noun="livros"
      @go="page = $event"
    />

    <div class="actions">
      <button
        type="button"
        class="button primary"
        :disabled="isRegistering || markedRows.length === 0"
        @click="registerMarked"
      >
        Cadastrar {{ markedRows.length }}
        {{ markedRows.length === 1 ? 'marcado' : 'marcados' }}
      </button>
      <button type="button" class="button" :disabled="isRegistering" @click="markAll(true)">
        Marcar todos
      </button>
      <button type="button" class="button" :disabled="isRegistering" @click="markAll(false)">
        Desmarcar todos
      </button>
      <button type="button" class="button" :disabled="isRegistering" @click="emit('again')">
        Ler outra foto
      </button>
    </div>
  </div>
</template>

<style scoped>
.list {
  display: grid;
  gap: 12px;
}

.count {
  font-size: var(--text-large);
}

.books {
  display: grid;
  gap: 10px;
  padding: 0;
  list-style: none;
}

.book {
  display: grid;
  grid-template-columns: auto 3fr 2fr 5.5rem auto;
  align-items: center;
  gap: 10px;
}

input[type='text'] {
  min-width: 0;
  padding: 8px 12px;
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
  text-align: center;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 14px;
  margin-top: 8px;
}
</style>
