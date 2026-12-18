<script setup lang="ts">
import AnimationSettings from '@/components/AnimationSettings.vue'
import ButtonStyleSettings from '@/components/ButtonStyleSettings.vue'
import CoverToneSettings from '@/components/CoverToneSettings.vue'
import UpdateSettings from '@/components/UpdateSettings.vue'
import { useLook } from '@/composables/useLook'
import { useTheme } from '@/composables/useTheme'
import type { Look } from '@/types/look'
import type { ThemePreference } from '@/types/theme'

const { preference, choose } = useTheme()
const { look, choose: chooseLook } = useLook()

const looks: { value: Look; label: string; description: string }[] = [
  { value: 'lavender', label: 'Lavanda', description: 'Azul-marinho, lilás e marfim.' },
  { value: 'wood', label: 'Madeira e papel', description: 'Madeira e tons quentes.' },
  { value: 'painted', label: 'Estante pintada', description: 'Verde-azulado e latão.' },
]

const options: { value: ThemePreference; label: string; description: string }[] = [
  { value: 'system', label: 'Sistema', description: 'Acompanha o tema do Windows.' },
  { value: 'light', label: 'Claro', description: 'Sempre claro.' },
  { value: 'dark', label: 'Escuro', description: 'Sempre escuro.' },
]
</script>

<template>
  <h1>Configurações</h1>

  <section class="card">
    <fieldset>
      <legend>Estilo</legend>
      <p class="subtitle">Escolha o jeito da sua biblioteca.</p>
      <div class="options">
        <label v-for="option in looks" :key="option.value" class="option">
          <span class="preview" :class="option.value" aria-hidden="true" />
          <span>
            <input
              type="radio"
              name="look"
              :value="option.value"
              :checked="look === option.value"
              @change="chooseLook(option.value)"
            />
            {{ option.label }}
          </span>
          <small>{{ option.description }}</small>
        </label>
      </div>
    </fieldset>
  </section>

  <section class="card">
    <fieldset>
      <legend>Aparência</legend>
      <p class="subtitle">Escolha o tema do aplicativo.</p>
      <div class="options">
        <label v-for="option in options" :key="option.value" class="option">
          <span class="preview" :class="option.value" aria-hidden="true" />
          <span>
            <input
              type="radio"
              name="theme"
              :value="option.value"
              :checked="preference === option.value"
              @change="choose(option.value)"
            />
            {{ option.label }}
          </span>
          <small>{{ option.description }}</small>
        </label>
      </div>
    </fieldset>
  </section>

  <ButtonStyleSettings />

  <CoverToneSettings />

  <AnimationSettings />

  <UpdateSettings />
</template>

<style scoped>
fieldset {
  border: 0;
}

legend {
  font-size: var(--text-title);
  font-weight: 700;
}

.options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 18px;
  margin-top: 20px;
}

.option {
  display: grid;
  gap: 6px;
  padding: 14px;
  border: 2px solid transparent;
  outline: 1px solid var(--color-line);
  border-radius: 12px;
  cursor: pointer;
}

.option:has(:checked) {
  border-color: var(--color-emphasis);
}

.option:has(:focus-visible) {
  outline: 3px solid var(--color-accent);
}

input {
  margin-right: 8px;
  accent-color: var(--color-emphasis);
}

small {
  color: var(--color-text-muted);
}

.preview {
  height: 90px;
  border: 1px solid var(--color-line);
  border-radius: 8px;
}

/* Miniatures show each choice, so they do not follow the current one */
.preview.lavender {
  background:
    linear-gradient(#22223b 22%, transparent 22%),
    linear-gradient(#f2e9e4 58%, #c9ada7 58% 64%, #4a4e69 64% 76%, #f2e9e4 76%);
}

.preview.wood {
  background:
    linear-gradient(#3a2a1e 22%, transparent 22%),
    linear-gradient(#f3ecdf 58%, #b57c48 58% 64%, #8b5a32 64% 76%, #f3ecdf 76%);
}

.preview.painted {
  background:
    linear-gradient(#1d3a3c 22%, transparent 22%),
    linear-gradient(#efe5d3 58%, #43807b 58% 70%, #e2a93b 70% 76%, #efe5d3 76%);
}

/* The themes are shown with the colors of the chosen style */
.preview.system {
  background: linear-gradient(135deg, #f2e9e4 50%, #22223b 50%);
}

.preview.light {
  background: linear-gradient(#22223b 22%, #f2e9e4 22%);
}

.preview.dark {
  background: linear-gradient(#1c1c30 22%, #22223b 22%);
}

:root[data-look='wood'] .preview.system {
  background: linear-gradient(135deg, #f3ecdf 50%, #1b1511 50%);
}

:root[data-look='wood'] .preview.light {
  background: linear-gradient(#3a2a1e 22%, #f3ecdf 22%);
}

:root[data-look='wood'] .preview.dark {
  background: linear-gradient(#130f0c 22%, #1b1511 22%);
}

:root[data-look='painted'] .preview.system {
  background: linear-gradient(135deg, #efe5d3 50%, #0f1b1d 50%);
}

:root[data-look='painted'] .preview.light {
  background: linear-gradient(#1d3a3c 22%, #efe5d3 22%);
}

:root[data-look='painted'] .preview.dark {
  background: linear-gradient(#0a1315 22%, #0f1b1d 22%);
}
</style>
