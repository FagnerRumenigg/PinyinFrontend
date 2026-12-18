<script setup lang="ts">
import { computed, ref, useId, useTemplateRef } from 'vue'

import { useModalDialog } from '@/composables/useModalDialog'

import WelcomeScene from './WelcomeScene.vue'

/** A short tour of what the library does, one step at a time. */
const props = defineProps<{ isFirstVisit: boolean }>()
const emit = defineEmits<{ close: []; register: [] }>()

const TITLES = [
  'Boas-vindas à sua Biblioteca',
  'Cadastre do jeito mais fácil',
  'Monte as suas estantes',
  'Não perca nenhum de vista',
]

const titleId = useId()
useModalDialog(useTemplateRef<HTMLDialogElement>('dialog'))

const step = ref(0)
const isGoingBack = ref(false)
const isLast = computed(() => step.value === TITLES.length - 1)
const lastAction = computed(() =>
  props.isFirstVisit ? 'Cadastrar meu primeiro livro' : 'Cadastrar um livro',
)

function show(number: number) {
  isGoingBack.value = number < step.value
  step.value = number
}

function advance() {
  if (isLast.value) {
    emit('register')
  } else {
    show(step.value + 1)
  }
}
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="titleId"
    @keydown.esc.prevent.stop="emit('close')"
    @cancel.prevent="emit('close')"
  >
    <WelcomeScene :key="step" class="slide" :class="{ back: isGoingBack }" :step="step" />

    <div :key="step" class="page slide" :class="{ back: isGoingBack }" aria-live="polite">
      <h2 :id="titleId">{{ TITLES[step] }}</h2>
      <template v-if="step === 0">
        <p>Seus livros, HQs e mangás num lugar só, guardados neste computador.</p>
        <p class="hint">Em três passos mostramos o que dá para fazer.</p>
      </template>
      <ul v-else-if="step === 1">
        <li><strong>Cadastro manual:</strong> só o título já vale.</li>
        <li><strong>Cadastrar série:</strong> todos os volumes de uma vez.</li>
        <li><strong>Buscar no catálogo:</strong> pelo título ou ISBN.</li>
      </ul>
      <p v-else-if="step === 2">
        Crie uma estante, ponha os livros e arraste para arrumar. Veja de frente, pela lombada ou em
        pilha.
      </p>
      <!-- Collections are hidden for now
      <p>
        Anote quem levou cada livro, junte em coleções e guarde o que quer comprar. Se esquecer como
        faz, está tudo em <strong>Como fazer</strong>, no menu.
      </p>
      -->
      <p v-else>
        Anote quem levou cada livro e guarde o que quer comprar. Se esquecer como faz, está tudo em
        <strong>Como fazer</strong>, no menu.
      </p>
    </div>

    <footer>
      <button type="button" class="skip" @click="emit('close')">Pular</button>
      <div class="steps">
        <button
          v-for="(title, index) in TITLES"
          :key="title"
          type="button"
          :aria-label="`Passo ${index + 1}: ${title}`"
          :aria-current="index === step ? 'step' : undefined"
          @click="show(index)"
        />
      </div>
      <div class="actions">
        <button v-if="step > 0" type="button" class="button previous" @click="show(step - 1)">
          Voltar
        </button>
        <button type="button" class="button primary next" autofocus @click="advance">
          {{ isLast ? lastAction : 'Próximo' }}
        </button>
      </div>
    </footer>
  </dialog>
</template>

<style scoped>
dialog {
  width: min(720px, 92vw);
  max-height: 92vh;
  margin: auto;
  padding: 0;
  overflow-x: hidden;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-surface);
  background: var(--color-surface);
  color: var(--color-text);
  animation: rise 260ms cubic-bezier(0.23, 1, 0.32, 1);
}

dialog::backdrop {
  background: rgb(0 0 0 / 55%);
}

.page {
  min-height: 190px;
  padding: 24px 32px 8px;
}

h2 {
  margin-bottom: 10px;
}

ul {
  display: grid;
  gap: 6px;
  padding-left: 22px;
}

footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 16px 32px 24px;
}

.skip {
  border: 0;
  background: transparent;
  text-decoration: underline;
  cursor: pointer;
}

.steps {
  display: flex;
  gap: 8px;
}

.steps button {
  width: 14px;
  height: 14px;
  border: 2px solid var(--color-accent);
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
}

.steps button[aria-current] {
  background: var(--color-accent);
}

.actions {
  display: flex;
  gap: 12px;
}

.slide {
  animation: slide 240ms cubic-bezier(0.23, 1, 0.32, 1);
}

.slide.back {
  animation-name: slide-back;
}

@keyframes rise {
  from {
    opacity: 0;
    transform: scale(0.96);
  }
}

@keyframes slide {
  from {
    opacity: 0;
    transform: translateX(24px);
  }
}

@keyframes slide-back {
  from {
    opacity: 0;
    transform: translateX(-24px);
  }
}

@media (prefers-reduced-motion: reduce) {
  dialog,
  .slide {
    animation: none;
  }
}
</style>
