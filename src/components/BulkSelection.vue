<script setup lang="ts">
import { computed, watch } from 'vue'

import { listEveryCopy } from '@/api/copiesApi'
import { groupCopies, inShelfOrder, type CopyGroup } from '@/composables/bulkSelection'
import { useLoaded } from '@/composables/useLoaded'
import type { CopyListItem, Listing } from '@/types/copy'

/** The largest page the back-end gives. */
const PAGE_SIZE = 100

/** Marks many copies at once: all of the search, all of a series or all of an author. */
const selected = defineModel<number[]>({ required: true })
const props = defineProps<{
  query: string
  filter: Pick<Listing, 'collectionId' | 'excludedCollectionId' | 'unplaced'>
  /** The ones that cannot be marked */
  taken?: { has: (copy: CopyListItem) => boolean }
}>()

const {
  value: every,
  errorMessage,
  load,
} = useLoaded(() =>
  listEveryCopy(props.query, {
    sort: 'TITLE',
    size: PAGE_SIZE,
    searchAuthors: true,
    ...props.filter,
  }),
)
watch(() => JSON.stringify([props.query, props.filter]), load, { immediate: true })

const available = computed(() => (every.value ?? []).filter((copy) => !props.taken?.has(copy)))
const series = computed(() =>
  groupCopies(available.value, (copy) => (copy.series ? [copy.series] : [])),
)
const authors = computed(() => groupCopies(available.value, (copy) => copy.authors))
const choices = computed(() =>
  [
    { id: 'series', label: 'Marcar uma série', groups: series.value },
    { id: 'author', label: 'Marcar um autor', groups: authors.value },
  ].filter((choice) => choice.groups.length),
)

/** What was marked before stays marked. */
function mark(copies: CopyListItem[]) {
  const added = inShelfOrder(copies)
    .map((copy) => copy.id)
    .filter((id) => !selected.value.includes(id))
  selected.value = [...selected.value, ...added]
}

function markGroup(event: Event, groups: CopyGroup[]) {
  const select = event.target as HTMLSelectElement
  const group = groups.find((candidate) => candidate.name === select.value)
  // Back to the invitation, so that the same group can be chosen again
  select.value = ''
  if (group) {
    mark(group.copies)
  }
}
</script>

<template>
  <div v-if="available.length" class="bulk">
    <button type="button" class="button" @click="mark(available)">
      Selecionar todos ({{ available.length }})
    </button>
    <div v-for="choice in choices" :key="choice.id" class="field">
      <label :for="`mark-${choice.id}`" class="visually-hidden">{{ choice.label }}</label>
      <select :id="`mark-${choice.id}`" @change="markGroup($event, choice.groups)">
        <option value="">{{ choice.label }}…</option>
        <option v-for="group in choice.groups" :key="group.name" :value="group.name">
          {{ group.name }} ({{ group.copies.length }})
        </option>
      </select>
    </div>
  </div>
  <p v-else-if="errorMessage" role="alert">{{ errorMessage }}</p>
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
