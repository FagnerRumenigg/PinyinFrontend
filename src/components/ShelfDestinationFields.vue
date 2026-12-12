<script setup lang="ts">
import { rowLabel } from '@/composables/shelfLabels'
import type { Shelf, ShelfRow } from '@/types/shelf'

/** The two selects that say on which level of which shelf the books go. */
const shelfId = defineModel<number | null>('shelfId', { required: true })
const rowId = defineModel<number | null>('rowId', { required: true })
defineProps<{ shelves: Shelf[]; rows: ShelfRow[] }>()
</script>

<template>
  <div class="destination">
    <div class="field">
      <label for="place-shelf">Estante</label>
      <select id="place-shelf" v-model="shelfId">
        <option v-for="shelf in shelves" :key="shelf.id" :value="shelf.id">{{ shelf.name }}</option>
      </select>
    </div>
    <div class="field">
      <label for="place-row">Prateleira</label>
      <select id="place-row" v-model="rowId">
        <option v-for="row in rows" :key="row.id" :value="row.id">
          {{ rowLabel(row.position) }}
        </option>
      </select>
    </div>
  </div>
</template>

<style scoped>
.destination {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 20px;
}

.field {
  flex: 1 1 200px;
}
</style>
