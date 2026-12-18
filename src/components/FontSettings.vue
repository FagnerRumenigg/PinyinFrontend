<script setup lang="ts">
import { useAppearance } from '@/composables/useAppearance'
import { FONTS } from '@/types/fonts'

const { appearance, update } = useAppearance()
</script>

<template>
  <section class="card">
    <fieldset>
      <legend>Fontes</legend>
      <p class="subtitle">Escolha as letras dos títulos e dos textos.</p>
      <div class="fields">
        <label>
          Títulos
          <select
            :value="appearance.titleFont"
            @change="update({ titleFont: ($event.target as HTMLSelectElement).value })"
          >
            <option v-for="font in FONTS" :key="font.value" :value="font.value">
              {{ font.label }}
            </option>
          </select>
        </label>
        <label>
          Textos
          <select
            :value="appearance.bodyFont"
            @change="update({ bodyFont: ($event.target as HTMLSelectElement).value })"
          >
            <option v-for="font in FONTS" :key="font.value" :value="font.value">
              {{ font.label }}
            </option>
          </select>
        </label>
      </div>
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

.fields {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  margin-top: 20px;
}

label {
  display: grid;
  gap: 6px;
  min-width: 220px;
  font-weight: 700;
}

select {
  font-weight: 400;
}
</style>
