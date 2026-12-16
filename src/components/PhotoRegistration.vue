<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'

import { getAiKeyStatus } from '@/api/aiKeyApi'
import { ApiError } from '@/api/ApiError'
import { lookUpReading, readBookPhoto } from '@/api/bookPhotoApi'
import { readClipboard } from '@/composables/clipboard'
import { draftFromReading, type CopyDraft } from '@/composables/copyDraft'
import { openLink } from '@/composables/openLink'
import { openPhotoForReading, PHOTO_ACCEPT } from '@/composables/photo'
import { parseReadings, READING_PROMPT } from '@/composables/readingPrompt'
import type { BookPhotoReading, BookReadingFields, CatalogEdition } from '@/types/catalog'

import AppIcon from './AppIcon.vue'
import BookReadingList from './BookReadingList.vue'
import CatalogEditionList from './CatalogEditionList.vue'

const emit = defineEmits<{
  select: [edition: CatalogEdition]
  /** The person prefers the form: what was read goes along */
  manual: [typed: Partial<CopyDraft>]
  /** Every marked book of the photo was registered */
  registered: [count: number]
}>()

// The service refuses a missing or rejected key with this status
const KEY_PROBLEM = 409
// One row per line of the prompt, and one for the sideways bar, so that it is read by sliding sideways, not downwards
const PROMPT_LINES = READING_PROMPT.split('\n').length
const CHATS = [
  { name: 'Claude', address: 'https://claude.ai/new' },
  { name: 'ChatGPT', address: 'https://chatgpt.com/' },
]

const input = useTemplateRef('input')
const isReading = ref(false)
const reading = ref<BookPhotoReading | null>(null)
// The books of a photo with several of them, while the person goes through them
const books = ref<BookReadingFields[] | null>(null)
const errorMessage = ref<string | null>(null)
const needsKey = ref(false)

// The way that costs nothing: the person asks the AI chat they already use
const answer = ref('')
const answerError = ref<string | null>(null)
const copyMessage = ref<string | null>(null)
// An answer the person copied in the chat, found when they come back to the program
const copiedAnswer = ref<string | null>(null)
let lastClipboard = ''

// The shortcut: the program reads the photo itself, with the key of the person
const hasKey = ref(false)
getAiKeyStatus()
  .then((status) => (hasKey.value = status.configured === true))
  .catch(() => (hasKey.value = false))

async function copyPrompt() {
  try {
    await navigator.clipboard.writeText(READING_PROMPT)
    copyMessage.value = 'Prompt copiado. Cole no chat, junto com a foto do livro.'
  } catch {
    copyMessage.value = 'Não foi possível copiar. Selecione o texto do prompt e copie.'
  }
}

async function lookForCopiedAnswer() {
  if (reading.value || isReading.value || errorMessage.value) {
    return
  }
  const copied = await readClipboard()
  if (copied === lastClipboard) {
    return
  }
  lastClipboard = copied
  try {
    parseReadings(copied)
    copiedAnswer.value = copied
  } catch {
    copiedAnswer.value = null
  }
}

function useCopiedAnswer() {
  answer.value = copiedAnswer.value ?? ''
  copiedAnswer.value = null
  return readAnswer()
}

onMounted(() => {
  window.addEventListener('focus', lookForCopiedAnswer)
  void lookForCopiedAnswer()
})
onBeforeUnmount(() => window.removeEventListener('focus', lookForCopiedAnswer))

async function readAnswer() {
  if (isReading.value) {
    return
  }
  answerError.value = null
  isReading.value = true
  try {
    const readings = parseReadings(answer.value)
    if (readings.length === 1) {
      reading.value = await lookUpReading(readings[0]!)
    } else {
      books.value = readings
    }
    answer.value = ''
  } catch (error) {
    answerError.value = (error as Error).message
  } finally {
    isReading.value = false
  }
}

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
  books.value = null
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
  errorMessage.value = null
  input.value?.click()
}

function readAnother() {
  reading.value = null
  books.value = null
  errorMessage.value = null
}

async function lookUpBook(book: BookReadingFields) {
  if (isReading.value) {
    return
  }
  answerError.value = null
  isReading.value = true
  try {
    reading.value = await lookUpReading(book)
  } catch (error) {
    answerError.value = (error as Error).message
  } finally {
    isReading.value = false
  }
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

    <p v-if="isReading" class="state" role="status">Lendo…</p>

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
        <button v-if="books" type="button" class="button" @click="reading = null">
          Voltar à lista
        </button>
        <button v-else type="button" class="button" @click="readAnother">Ler outro livro</button>
      </div>
    </template>

    <template v-else-if="!books">
      <div class="intro">
        <AppIcon name="book" />
        <h2>Cadastrar com chat de IA</h2>
        <p>
          Use o chat de IA que você já tem, como o Claude ou o ChatGPT: ele lê a foto de um livro ou
          de uma estante inteira, e o programa procura a edição no catálogo. Não precisa de chave
          nem de custo extra.
        </p>
      </div>

      <ol class="steps">
        <li>
          <p>Copie o prompt.</p>
          <button type="button" class="button" @click="copyPrompt">Copiar prompt</button>
          <p v-if="copyMessage" class="hint" role="status">{{ copyMessage }}</p>
          <details>
            <summary>Ver o prompt</summary>
            <textarea
              class="prompt"
              :value="READING_PROMPT"
              :rows="PROMPT_LINES + 1"
              wrap="off"
              readonly
              aria-label="Prompt"
            />
          </details>
        </li>
        <li>
          <p>
            Abra o seu chat, cole o prompt e anexe a foto dos livros: capas, lombadas ou código de
            barras.
          </p>
          <div class="actions start">
            <button
              v-for="chat in CHATS"
              :key="chat.name"
              type="button"
              class="button"
              @click="openLink(chat.address)"
            >
              Abrir o {{ chat.name }}
            </button>
          </div>
        </li>
        <li>
          <label for="reading-answer">Cole aqui a resposta da IA.</label>
          <textarea
            id="reading-answer"
            v-model="answer"
            rows="5"
            spellcheck="false"
            :aria-invalid="!!answerError"
          />
          <p v-if="answerError" class="error" role="alert">{{ answerError }}</p>
          <div v-if="copiedAnswer" class="copied" role="status">
            <p>Encontrei uma resposta copiada.</p>
            <button type="button" class="button primary" @click="useCopiedAnswer">
              Usar a resposta copiada
            </button>
          </div>
          <button
            type="button"
            class="button primary"
            :disabled="!answer.trim()"
            @click="readAnswer"
          >
            Ler resposta
          </button>
        </li>
      </ol>

      <div class="shortcut">
        <template v-if="hasKey">
          <p>Prefere um clique só? O programa lê a foto com a sua chave de IA.</p>
          <button type="button" class="button" @click="input?.click()">
            Escolher foto e ler agora
          </button>
          <p class="hint">
            A foto é enviada ao Claude, da Anthropic, e a leitura é cobrada na sua chave.
          </p>
        </template>
        <p v-else class="hint">
          Quer um clique só, sem copiar e colar? Guarde uma chave de IA em
          <RouterLink :to="{ name: 'settings' }">Configurações</RouterLink>.
        </p>
      </div>
    </template>

    <!-- Kept alive behind the other screens, so that what was corrected in it is not lost -->
    <template v-if="books">
      <p v-if="answerError" class="error" role="alert">{{ answerError }}</p>
      <BookReadingList
        v-show="!isReading && !errorMessage && !reading"
        :readings="books"
        @look-up="lookUpBook"
        @registered="emit('registered', $event)"
        @again="readAnother"
      />
    </template>
  </div>
</template>

<style scoped>
.intro {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 12px 0;
  text-align: center;
}

.steps {
  display: grid;
  gap: 18px;
  padding-left: 22px;
}

.steps li {
  display: grid;
  gap: 8px;
  justify-items: start;
}

textarea {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid var(--color-text-muted);
  border-radius: 8px;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  resize: vertical;
}

details {
  width: 100%;
}

.prompt {
  overflow-x: auto;
  resize: none;
  white-space: pre;
}

.copied {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.error {
  color: var(--color-error);
}

.shortcut {
  display: grid;
  justify-items: start;
  gap: 8px;
  margin-top: 22px;
  padding-top: 16px;
  border-top: 1px solid var(--color-accent);
}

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

.actions.start {
  justify-content: flex-start;
  margin-top: 0;
}

.count {
  font-size: var(--text-large);
}
</style>
