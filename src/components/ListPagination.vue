<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

import { pageNumbers } from '@/composables/pageNumbers'

const props = withDefaults(
  defineProps<{
    /** The address of each page; without it, the pages are asked with the go event */
    locationFor?: (page: number) => RouteLocationRaw
    page: number
    totalPages: number
    pageSize: number
    total: number
    /** What is being listed, in the plural */
    noun?: string
  }>(),
  { noun: 'exemplares' },
)

const emit = defineEmits<{ go: [page: number] }>()

const control = computed(() => (props.locationFor ? RouterLink : 'button'))

function reach(page: number) {
  return props.locationFor
    ? { to: props.locationFor(page) }
    : { type: 'button', onClick: () => emit('go', page) }
}

const pages = computed(() => pageNumbers(props.page, props.totalPages))
const first = computed(() => (props.page - 1) * props.pageSize + 1)
const last = computed(() => Math.min(props.page * props.pageSize, props.total))
</script>

<template>
  <div class="pagination">
    <p>Mostrando {{ first }}–{{ last }} de {{ total }} {{ noun }}</p>
    <nav v-if="totalPages > 1" aria-label="Páginas">
      <component :is="control" v-if="page > 1" v-bind="reach(page - 1)" class="button">
        Anterior
      </component>
      <button v-else type="button" class="button" disabled>Anterior</button>

      <template v-for="(number, index) in pages" :key="number ?? `gap-${index}`">
        <span v-if="number === null">…</span>
        <component
          :is="control"
          v-else
          v-bind="reach(number)"
          class="button number"
          :class="{ primary: number === page }"
          :aria-current="number === page ? 'page' : undefined"
        >
          {{ number }}
        </component>
      </template>

      <component :is="control" v-if="page < totalPages" v-bind="reach(page + 1)" class="button">
        Próxima
      </component>
      <button v-else type="button" class="button" disabled>Próxima</button>
    </nav>
  </div>
</template>

<style scoped>
.pagination,
nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.pagination {
  justify-content: space-between;
  margin-top: 16px;
}

.button {
  padding: 8px 14px;
}
</style>
