<script setup lang="ts">
import { useAppearance } from '@/composables/useAppearance'
import type { ButtonStyle } from '@/types/buttonStyle'

const { appearance, update } = useAppearance()

const OPTIONS: { value: ButtonStyle; label: string; description: string }[] = [
  { value: 'text', label: 'Texto', description: 'Cada botão mostra o nome.' },
  {
    value: 'icons',
    label: 'Ícones',
    description:
      'Os botões com desenho mostram só ele; o nome aparece ao passar o mouse. Os demais continuam com texto.',
  },
]
</script>

<template>
  <section class="card">
    <fieldset>
      <legend>Botões</legend>
      <p class="subtitle">Escolha como os botões aparecem.</p>
      <ul>
        <li v-for="option in OPTIONS" :key="option.value">
          <label>
            <input
              type="radio"
              name="button-style"
              :value="option.value"
              :checked="appearance.buttonStyle === option.value"
              @change="update({ buttonStyle: option.value })"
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
