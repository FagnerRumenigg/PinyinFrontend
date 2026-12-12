<script setup lang="ts">
import { rowLabel } from '@/composables/shelfLabels'
import type { Named } from '@/composables/useGrowingOptions'
import type { ShelfRow } from '@/types/shelf'

import GrowingSelect from './GrowingSelect.vue'

/** The two selects that say on which level of which shelf the books go. */
const shelfId = defineModel<number | null>('shelfId', { required: true })
const rowId = defineModel<number | null>('rowId', { required: true })
defineProps<{ shelves: Named[]; hasMoreShelves: boolean; rows: ShelfRow[] }>()
const emit = defineEmits<{ moreShelves: [] }>()
</script>

<template>
  <div class="destination">
    <div class="field">
      <label for="place-shelf">Estante</label>
      <GrowingSelect
        id="place-shelf"
        v-model="shelfId"
        :options="shelves"
        :has-more="hasMoreShelves"
        more-label="Mais estantes…"
        @more="emit('moreShelves')"
      />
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
