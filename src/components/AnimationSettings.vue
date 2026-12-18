<script setup lang="ts">
import { isStillBySystem, type Animation } from '@/composables/animations'
import { useAppearance } from '@/composables/useAppearance'

const OPTIONS: { value: Animation; label: string; description: string }[] = [
  { value: 'screens', label: 'Troca de tela', description: 'A passagem de uma tela para outra.' },
  { value: 'arrival', label: 'Livro novo', description: 'O livro que entra na estante.' },
  { value: 'opening', label: 'Abrir o livro', description: 'O livro que sai do lugar e se abre.' },
  { value: 'lending', label: 'Carimbo de empréstimo', description: 'O carimbo que bate na capa.' },
  { value: 'takeout', label: 'Tirar da estante', description: 'O livro que sai da prateleira.' },
  {
    value: 'removal',
    label: 'Saída do acervo',
    description: 'O livro removido que cai e vai embora.',
  },
]

const { appearance, setAnimation } = useAppearance()
const isStill = isStillBySystem()

function toggle(animation: Animation, event: Event) {
  setAnimation(animation, (event.target as HTMLInputElement).checked)
}
</script>

<template>
  <section class="card">
    <fieldset>
      <legend>Animações</legend>
      <p class="subtitle">
        {{
          isStill
            ? 'O Windows está com as animações desligadas, então elas ficam desligadas aqui também.'
            : 'Escolha o que se mexe no aplicativo.'
        }}
      </p>
      <ul>
        <li v-for="option in OPTIONS" :key="option.value">
          <label>
            <input
              type="checkbox"
              :value="option.value"
              :checked="!isStill && !appearance.stillAnimations.includes(option.value)"
              :disabled="isStill"
              @change="toggle(option.value, $event)"
            />
            <span>
              {{ option.label }}
              <small>{{ option.description }}</small>
            </span>
          </label>
        </li>
      </ul>
    </fieldset>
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
  display: grid;
  gap: 14px;
  margin-top: 20px;
  list-style: none;
}

label {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  cursor: pointer;
}

input {
  margin-top: 5px;
  accent-color: var(--color-emphasis);
}

small {
  display: block;
  color: var(--color-text-muted);
}
</style>
