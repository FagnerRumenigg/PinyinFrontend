<script setup lang="ts">
import { computed } from 'vue'

import AnimationSettings from '@/components/AnimationSettings.vue'
import ButtonStyleSettings from '@/components/ButtonStyleSettings.vue'
import ColorSettings from '@/components/ColorSettings.vue'
import CoverToneSettings from '@/components/CoverToneSettings.vue'
import FontSettings from '@/components/FontSettings.vue'
import FormStatus from '@/components/FormStatus.vue'
import UpdateSettings from '@/components/UpdateSettings.vue'
import { useAppearance } from '@/composables/useAppearance'
import { useSubmission } from '@/composables/useSubmission'
import { LOOK_CHOICES, type LookChoice } from '@/types/look'
import type { ThemePreference } from '@/types/theme'

const { appearance, scheme, saveFailed, update, chooseLook, restore } = useAppearance()
const { isSaving, errorMessage, submit: restoreStandard } = useSubmission<void, void>(restore)

const currentLook = computed(
  () => LOOK_CHOICES.find((look) => look.value === appearance.value.look) ?? LOOK_CHOICES[0]!,
)

// The miniatures of the themes are drawn with the colors of the look in use
const themeColors = computed(() => ({
  '--light-masthead': currentLook.value.light.masthead,
  '--light-background': currentLook.value.light.background,
  '--dark-masthead': currentLook.value.dark.masthead,
  '--dark-background': currentLook.value.dark.background,
}))

/** The miniature of a look is drawn in the scheme in use. */
function swatchColors(look: LookChoice) {
  const swatch = scheme.value === 'dark' ? look.dark : look.light
  return {
    '--masthead': swatch.masthead,
    '--background': swatch.background,
    '--plank': swatch.plank,
    '--frame': swatch.frame,
  }
}

const options: { value: ThemePreference; label: string; description: string }[] = [
  { value: 'system', label: 'Sistema', description: 'Acompanha o tema do Windows.' },
  { value: 'light', label: 'Claro', description: 'Sempre claro.' },
  { value: 'dark', label: 'Escuro', description: 'Sempre escuro.' },
]
</script>

<template>
  <h1>Configurações</h1>

  <FormStatus
    v-if="saveFailed"
    message="O serviço não respondeu, então o visual vale só nesta janela por enquanto."
  />

  <section class="card">
    <fieldset>
      <legend>Estilo</legend>
      <p class="subtitle">Escolha o jeito da sua biblioteca.</p>
      <div class="options">
        <label v-for="option in LOOK_CHOICES" :key="option.value" class="option">
          <span class="preview look" :style="swatchColors(option)" aria-hidden="true" />
          <span>
            <input
              type="radio"
              name="look"
              :value="option.value"
              :checked="appearance.look === option.value"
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
      <div class="options" :style="themeColors">
        <label v-for="option in options" :key="option.value" class="option">
          <span class="preview" :class="option.value" aria-hidden="true" />
          <span>
            <input
              type="radio"
              name="theme"
              :value="option.value"
              :checked="appearance.theme === option.value"
              @change="update({ theme: option.value })"
            />
            {{ option.label }}
          </span>
          <small>{{ option.description }}</small>
        </label>
      </div>
    </fieldset>
  </section>

  <FontSettings />

  <ColorSettings />

  <ButtonStyleSettings />

  <CoverToneSettings />

  <AnimationSettings />

  <section class="card">
    <fieldset>
      <legend>Visual padrão</legend>
      <p class="subtitle">
        Volta o estilo, as cores, as fontes, os botões e as animações ao que o aplicativo traz.
      </p>
      <FormStatus :message="errorMessage" />
      <button type="button" class="button restore" :disabled="isSaving" @click="restoreStandard()">
        Restaurar o visual padrão
      </button>
    </fieldset>
  </section>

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
  align-content: start;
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
.preview.look {
  background:
    linear-gradient(var(--masthead) 22%, transparent 22%),
    linear-gradient(
      var(--background) 58%,
      var(--plank) 58% 64%,
      var(--frame) 64% 76%,
      var(--background) 76%
    );
}

.preview.system {
  background: linear-gradient(135deg, var(--light-background) 50%, var(--dark-background) 50%);
}

.preview.light {
  background: linear-gradient(var(--light-masthead) 22%, var(--light-background) 22%);
}

.preview.dark {
  background: linear-gradient(var(--dark-masthead) 22%, var(--dark-background) 22%);
}
</style>
