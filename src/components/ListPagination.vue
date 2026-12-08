<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import { pageNumbers } from '@/composables/pageNumbers'
import { libraryLocation } from '@/router/search'

const props = defineProps<{
  term: string
  page: number
  totalPages: number
  pageSize: number
  total: number
}>()

const pages = computed(() => pageNumbers(props.page, props.totalPages))
const first = computed(() => (props.page - 1) * props.pageSize + 1)
const last = computed(() => Math.min(props.page * props.pageSize, props.total))
</script>

<template>
  <div class="pagination">
    <p>Mostrando {{ first }}–{{ last }} de {{ total }} exemplares</p>
    <nav v-if="totalPages > 1" aria-label="Páginas">
      <RouterLink v-if="page > 1" :to="libraryLocation(term, page - 1)" class="button">
        Anterior
      </RouterLink>
      <button v-else type="button" class="button" disabled>Anterior</button>

      <template v-for="(number, index) in pages" :key="number ?? `gap-${index}`">
        <span v-if="number === null">…</span>
        <RouterLink
          v-else
          :to="libraryLocation(term, number)"
          class="button number"
          :class="{ primary: number === page }"
          :aria-current="number === page ? 'page' : undefined"
        >
          {{ number }}
        </RouterLink>
      </template>

      <RouterLink v-if="page < totalPages" :to="libraryLocation(term, page + 1)" class="button">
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
