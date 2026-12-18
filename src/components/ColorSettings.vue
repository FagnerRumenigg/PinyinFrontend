<script setup lang="ts">
import { computed } from 'vue'

import { READABLE_CONTRAST, contrastRatio, currentColor } from '@/composables/colorValues'
import { useAppearance } from '@/composables/useAppearance'
import type { ColorToken } from '@/types/appearance'

const { appearance, scheme, setColor, resetColor, clearColors } = useAppearance()

const GROUPS: { title: string; colors: { token: ColorToken; label: string }[] }[] = [
  {
    title: 'Geral',
    colors: [
      { token: 'background', label: 'Fundo' },
      { token: 'surface', label: 'Quadros e campos' },
      { token: 'text', label: 'Texto' },
      { token: 'text-muted', label: 'Texto de apoio' },
      { token: 'primary', label: 'Botão principal' },
      { token: 'on-primary', label: 'Texto do botão principal' },
      { token: 'accent', label: 'Destaque dos links' },
      { token: 'emphasis', label: 'Opção escolhida' },
      { token: 'choice', label: 'Aba escolhida' },
      { token: 'choice-text', label: 'Texto da aba escolhida' },
      { token: 'choice-mark', label: 'Traço da aba escolhida' },
      { token: 'error', label: 'Erro' },
    ],
  },
  {
    title: 'Menu',
    colors: [
      { token: 'masthead', label: 'Barra do topo' },
      { token: 'masthead-text', label: 'Texto da barra' },
      { token: 'masthead-current', label: 'Tela atual' },
      { token: 'masthead-current-text', label: 'Texto da tela atual' },
    ],
  },
  {
    title: 'Estante',
    colors: [
      { token: 'frame', label: 'Moldura' },
      { token: 'frame-light', label: 'Moldura, parte clara' },
      { token: 'frame-dark', label: 'Moldura, parte escura' },
      { token: 'frame-text', label: 'Texto da moldura' },
      { token: 'shelf-back', label: 'Fundo da prateleira' },
      { token: 'shelf-side', label: 'Lado da prateleira' },
      { token: 'plank', label: 'Tábua' },
      { token: 'plank-edge', label: 'Borda da tábua' },
    ],
  },
]

/** Text and the color it is read over; the first of each pair is written on the second. */
const READABLE_PAIRS: { text: ColorToken; over: ColorToken; label: string }[] = [
  { text: 'text', over: 'background', label: 'Texto sobre o fundo' },
  { text: 'text', over: 'surface', label: 'Texto sobre os quadros' },
  { text: 'on-primary', over: 'primary', label: 'Texto do botão principal' },
  { text: 'masthead-text', over: 'masthead', label: 'Texto da barra do topo' },
  { text: 'frame-text', over: 'frame', label: 'Texto da moldura' },
]

const changed = computed(() => appearance.value.colors[scheme.value])

const values = computed(() => {
  // The colors in use are read from the page, so they follow the look, the theme and the changes
  void [appearance.value.look, scheme.value, changed.value]
  return Object.fromEntries(
    GROUPS.flatMap((group) => group.colors).map(({ token }) => [token, currentColor(token)]),
  ) as Record<ColorToken, string>
})

const hardToRead = computed(() =>
  READABLE_PAIRS.map((pair) => ({
    ...pair,
    ratio: contrastRatio(currentColor(pair.text), currentColor(pair.over)),
  })).filter(
    // The same dependencies as the colors shown
    (pair) => values.value && pair.ratio < READABLE_CONTRAST,
  ),
)

function pick(token: ColorToken, event: Event) {
  setColor(scheme.value, token, (event.target as HTMLInputElement).value)
}
</script>

<template>
  <section class="card">
    <fieldset>
      <legend>Cores</legend>
      <p class="subtitle">
        Mude as cores do tema {{ scheme === 'dark' ? 'escuro' : 'claro' }}, que é o que está em uso.
        Para mudar as do outro, troque o tema em Aparência. Ao escolher outro estilo, as cores
        voltam às dele.
      </p>

      <ul v-if="hardToRead.length" class="warning" role="status">
        <li v-for="pair in hardToRead" :key="pair.label">
          {{ pair.label }}: contraste baixo ({{ pair.ratio.toFixed(1).replace('.', ',') }} para 1);
          o ideal é 4,5 ou mais.
        </li>
      </ul>

      <div v-for="group in GROUPS" :key="group.title" class="group">
        <h3>{{ group.title }}</h3>
        <ul class="colors">
          <li v-for="color in group.colors" :key="color.token">
            <label>
              <input
                type="color"
                :name="`color-${color.token}`"
                :value="values[color.token]"
                @input="pick(color.token, $event)"
              />
              {{ color.label }}
            </label>
            <button
              v-if="changed[color.token]"
              type="button"
              class="reset"
              :aria-label="`Voltar a cor original: ${color.label}`"
              @click="resetColor(scheme, color.token)"
            >
              Voltar
            </button>
          </li>
        </ul>
      </div>

      <button type="button" class="button" @click="clearColors">Voltar às cores do estilo</button>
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

.warning {
  margin: 16px 0 0;
  padding: 12px 16px;
  border-left: 5px solid var(--color-error);
  background: var(--color-surface);
  color: var(--color-error);
  list-style: none;
}

.group {
  margin: 24px 0;
}

h3 {
  margin-bottom: 12px;
  font-size: var(--text-large);
}

.colors {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 10px 24px;
  list-style: none;
}

li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

label {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
}

input[type='color'] {
  width: 44px;
  height: 32px;
  padding: 0;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-control);
  background: none;
  cursor: pointer;
}

.reset {
  border: 0;
  background: none;
  color: var(--color-accent);
  text-decoration: underline;
  cursor: pointer;
}
</style>
