<script setup lang="ts">
import { computed, watch } from 'vue'

import { listSelectionIds, summarizeSelection } from '@/api/copiesApi'
import { useLoaded } from '@/composables/useLoaded'
import { useSubmission } from '@/composables/useSubmission'
import type { ChosenGroup, SelectionFilter } from '@/types/copy'

/** Marks many copies at once: all of the search, all of a series or all of an author. */
const selected = defineModel<number[]>({ required: true })
const props = defineProps<{
  query: string
  filter: SelectionFilter
}>()

const {
  value: summary,
  errorMessage,
  load,
} = useLoaded(() => summarizeSelection(props.query, props.filter))
watch(() => JSON.stringify([props.query, props.filter]), load, { immediate: true })

const choices = computed(() =>
  [
    {
      id: 'series',
      label: 'Marcar uma série',
      groups: summary.value?.series ?? [],
      choose: (name: string): ChosenGroup => ({ series: name }),
    },
    {
      id: 'author',
      label: 'Marcar um autor',
      groups: summary.value?.authors ?? [],
      choose: (name: string): ChosenGroup => ({ author: name }),
    },
  ].filter((choice) => choice.groups.length),
)

const {
  isSaving: isMarking,
  errorMessage: markError,
  submit,
} = useSubmission((group: ChosenGroup | null) => listSelectionIds(props.query, props.filter, group))

/** What was marked before stays marked. */
async function mark(group: ChosenGroup | null) {
  const ids = await submit(group)
  if (ids) {
    selected.value = [...selected.value, ...ids.filter((id) => !selected.value.includes(id))]
  }
}

function markChosen(event: Event, choose: (name: string) => ChosenGroup) {
  const select = event.target as HTMLSelectElement
  const name = select.value
  // Back to the invitation, so that the same group can be chosen again
  select.value = ''
  if (name) {
    mark(choose(name))
  }
}
</script>

<template>
  <div v-if="summary?.total" class="bulk">
    <button type="button" class="button" :disabled="isMarking" @click="mark(null)">
      Selecionar todos ({{ summary.total }})
    </button>
    <div v-for="choice in choices" :key="choice.id" class="field">
      <label :for="`mark-${choice.id}`" class="visually-hidden">{{ choice.label }}</label>
      <select
        :id="`mark-${choice.id}`"
        :disabled="isMarking"
        @change="markChosen($event, choice.choose)"
      >
        <option value="">{{ choice.label }}…</option>
        <option v-for="group in choice.groups" :key="group.name" :value="group.name">
          {{ group.name }} ({{ group.count }})
        </option>
      </select>
    </div>
  </div>
  <p v-if="errorMessage ?? markError" role="alert">{{ errorMessage ?? markError }}</p>
</template>

<style scoped>
.bulk {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
}

.field {
  flex: 0 1 260px;
}

select {
  width: 100%;
}
</style>
