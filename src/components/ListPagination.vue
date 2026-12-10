<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

import { pageNumbers } from '@/composables/pageNumbers'

const props = withDefaults(
  defineProps<{
    locationFor: (page: number) => RouteLocationRaw
    page: number
    totalPages: number
    pageSize: number
    total: number
    /** What is being listed, in the plural */
    noun?: string
  }>(),
  { noun: 'exemplares' },
)

const pages = computed(() => pageNumbers(props.page, props.totalPages))
const first = computed(() => (props.page - 1) * props.pageSize + 1)
const last = computed(() => Math.min(props.page * props.pageSize, props.total))
</script>

<template>
  <div class="pagination">
    <p>Mostrando {{ first }}–{{ last }} de {{ total }} {{ noun }}</p>
    <nav v-if="totalPages > 1" aria-label="Páginas">
      <RouterLink v-if="page > 1" :to="locationFor(page - 1)" class="button"> Anterior </RouterLink>
      <button v-else type="button" class="button" disabled>Anterior</button>

      <template v-for="(number, index) in pages" :key="number ?? `gap-${index}`">
        <span v-if="number === null">…</span>
        <RouterLink
          v-else
          :to="locationFor(number)"
          class="button number"
          :class="{ primary: number === page }"
          :aria-current="number === page ? 'page' : undefined"
        >
          {{ number }}
        </RouterLink>
      </template>

      <RouterLink v-if="page < totalPages" :to="locationFor(page + 1)" class="button">
        Próxima
      </RouterLink>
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
