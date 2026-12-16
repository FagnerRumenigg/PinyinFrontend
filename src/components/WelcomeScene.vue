<script setup lang="ts">
import BookCover from './BookCover.vue'

/** The drawing of each step of the welcome. */
defineProps<{ step: number }>()

const SPINES = [
  { color: '#1F4260', height: 150 },
  { color: '#1F4260', height: 150 },
  { color: '#2F5D5A', height: 135 },
  { color: '#6E1F5C', height: 165 },
  { color: '#7A2E2E', height: 140 },
  { color: '#8A4B14', height: 140 },
  { color: '#3A3F8F', height: 155 },
  { color: '#214E32', height: 130 },
]
const PHOTOGRAPHED = SPINES.slice(1, 6)
</script>

<template>
  <div class="scene" aria-hidden="true">
    <div v-if="step === 0" class="books">
      <BookCover class="cover-drawn" title="Dom Casmurro" color="#1F4260" />
      <BookCover class="cover-drawn" title="Vinland Saga" color="#2F5D5A" />
      <BookCover class="cover-drawn" title="A hora da estrela" color="#7A2E2E" />
    </div>
    <div v-else-if="step === 1" class="chat">
      <div class="bubble mine">
        Que livros são esses?
        <div class="books small">
          <span
            v-for="(spine, index) in PHOTOGRAPHED"
            :key="index"
            class="spine"
            :style="{ backgroundColor: spine.color, height: `${spine.height * 0.4}px` }"
          />
        </div>
      </div>
      <div class="bubble">Encontrei 5 livros. Aqui está a lista.</div>
    </div>
    <div v-else-if="step === 2" class="books close">
      <span
        v-for="(spine, index) in SPINES"
        :key="index"
        class="spine"
        :style="{ backgroundColor: spine.color, height: `${spine.height}px` }"
      />
    </div>
    <template v-else>
      <div class="tags">
        <span>Emprestados</span>
        <span>Coleções</span>
        <span>Quero comprar</span>
      </div>
      <div class="books">
        <div class="lent">
          <BookCover class="cover-drawn smaller" title="Sandman" color="#2E2E6E" />
          <small class="badge">Emprestado</small>
        </div>
      </div>
    </template>
    <div v-if="step !== 1" class="plank" />
  </div>
</template>

<style scoped>
.scene {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  height: 230px;
  padding: 20px 32px 26px;
  background: rgb(0 0 0 / 9%);
}

.books {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 10px;
}

.books.close,
.books.small {
  gap: 4px;
}

.books.small {
  justify-content: flex-end;
  padding-top: 4px;
}

.cover-drawn {
  --cover-width: 96px;
}

.cover-drawn.smaller {
  --cover-width: 80px;
}

.spine {
  width: 34px;
  border-top: 3px solid #d9b45c;
  border-bottom: 3px solid #d9b45c;
  border-radius: 4px;
}

.plank {
  height: 16px;
  border-top: 4px solid var(--color-wood-light);
  border-radius: 3px;
  background: var(--color-wood);
  box-shadow: 0 8px 12px rgb(0 0 0 / 22%);
}

.chat {
  display: grid;
  gap: 8px;
  align-self: center;
  width: min(420px, 100%);
  margin: auto 0;
}

.bubble {
  padding: 8px 14px;
  border-radius: 14px;
  background: var(--color-surface);
  box-shadow: 0 2px 8px rgb(0 0 0 / 18%);
}

.bubble.mine {
  justify-self: end;
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.tags {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-bottom: 18px;
}

.tags span {
  padding: 4px 14px;
  border: 1px solid var(--color-accent);
  border-radius: 999px;
  background: var(--color-surface);
}

.lent {
  position: relative;
}

.badge {
  position: absolute;
  bottom: 6px;
  left: 50%;
  translate: -50%;
  white-space: nowrap;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--color-surface);
}
</style>
