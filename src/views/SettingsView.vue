<script setup lang="ts">
import AiKeySettings from '@/components/AiKeySettings.vue'
import AnimationSettings from '@/components/AnimationSettings.vue'
import ButtonStyleSettings from '@/components/ButtonStyleSettings.vue'
import CoverToneSettings from '@/components/CoverToneSettings.vue'
import UpdateSettings from '@/components/UpdateSettings.vue'
import { useTheme } from '@/composables/useTheme'
import type { ThemePreference } from '@/types/theme'

const { preference, choose } = useTheme()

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

  <AiKeySettings />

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
  outline: 1px solid var(--color-accent);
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
  border: 1px solid var(--color-text-muted);
  border-radius: 8px;
}

/* Miniatures show each theme, so they do not follow the current one */
.preview.system {
  background: linear-gradient(135deg, #c4c4c1 50%, #121016 50%);
}

.preview.light {
  background: linear-gradient(90deg, #2c2c2a 25%, #c4c4c1 25%);
}

.preview.dark {
  background: linear-gradient(90deg, #19151f 25%, #121016 25%);
}
</style>
