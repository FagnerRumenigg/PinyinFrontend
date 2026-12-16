<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

import FormStatus from './FormStatus.vue'

/** What is marked and what to do with it, always in sight at the top of the window. */
const props = defineProps<{
  actionLabel: string
  /** true while the marked ones cannot be sent, even if there are some */
  isBlocked: boolean
  /** Where cancelling goes */
  back: RouteLocationRaw
  errorMessage: string | null
  /** true when the action destroys what is marked */
  isDestructive?: boolean
}>()

const selected = defineModel<number[]>({ required: true })

const count = computed(() =>
  selected.value.length === 1 ? '1 selecionado' : `${selected.value.length} selecionados`,
)
const isDisabled = computed(() => props.isBlocked || !selected.value.length)
</script>

<template>
  <div class="selection-bar">
    <div class="line">
      <p class="count" role="status">{{ count }}</p>
      <button v-if="selected.length" type="button" class="clear" @click="selected = []">
        Limpar seleção
      </button>
      <RouterLink :to="back" class="button cancel">Cancelar</RouterLink>
      <button
        type="submit"
        class="button"
        :class="isDestructive ? 'danger' : 'primary'"
        :disabled="isDisabled"
      >
        {{ actionLabel }}
      </button>
    </div>
    <FormStatus :message="errorMessage" />
  </div>
</template>

<style scoped>
.selection-bar {
  position: sticky;
  top: 0;
  z-index: 5;
  margin-top: 20px;
  padding: 12px 0;
  border-bottom: 1px solid var(--color-line);
  background: var(--color-background);
}

.line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}

.count {
  font-weight: 700;
}

.clear {
  border: 0;
  background: transparent;
  text-decoration: underline;
  cursor: pointer;
}

.cancel {
  margin-left: auto;
}
</style>
