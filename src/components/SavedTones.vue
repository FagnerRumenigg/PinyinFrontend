<script setup lang="ts">
import { deleteCustomTone, getCustomTones } from '@/api/coverTonesApi'
import { useNotice } from '@/composables/useNotice'
import { useNumberedPages } from '@/composables/useNumberedPages'
import { useSubmission } from '@/composables/useSubmission'
import type { CustomTone } from '@/types/coverTones'

import FormStatus from './FormStatus.vue'
import ListPagination from './ListPagination.vue'
import LoadFailure from './LoadFailure.vue'
import ToneMaker from './ToneMaker.vue'
import ToneSwatch from './ToneSwatch.vue'

/** The tones the user made: to mark like the others, to delete and to make more. */
defineProps<{ selected: string[]; busy: boolean }>()
const emit = defineEmits<{ toggle: [color: string]; removed: [] }>()

const PAGE_SIZE = 12

const { notify } = useNotice()
const { items, total, totalPages, isLoading, errorMessage, page, show } = useNumberedPages(
  (index) => getCustomTones(index, PAGE_SIZE),
)
const removal = useSubmission((id: number) => deleteCustomTone(id).then(() => true))
const removalError = removal.errorMessage

/** A new tone goes to the end of the list, so the last page is shown. */
async function showSaved() {
  await show(page.value)
  if (totalPages.value > page.value) {
    await show(totalPages.value)
  }
}

async function remove(tone: CustomTone) {
  if (!(await removal.submit(tone.id))) {
    return
  }
  notify(`Tom ${tone.color} apagado.`)
  emit('removed')
  await show(page.value)
  // The page is left when its only tone was deleted
  if (items.value.length === 0 && page.value > 1) {
    await show(page.value - 1)
  }
}

show(1)
</script>

<template>
  <div class="saved">
    <h3>Meus tons</h3>
    <FormStatus :message="removalError" />
    <LoadFailure v-if="errorMessage" :message="errorMessage" @retry="show(page)" />
    <p v-else-if="isLoading && !items.length" role="status">Carregando…</p>
    <p v-else-if="!items.length" class="hint">
      Nenhum tom salvo ainda. Faça um na roda de cores abaixo.
    </p>
    <template v-else>
      <ul>
        <li v-for="tone in items" :key="tone.id">
          <ToneSwatch
            :color="tone.color"
            :selected="selected"
            :busy="busy"
            @toggle="emit('toggle', $event)"
          />
          <button type="button" class="remove" @click="remove(tone)">
            Apagar<span class="visually-hidden"> o tom {{ tone.color }}</span>
          </button>
        </li>
      </ul>
      <ListPagination
        v-if="totalPages > 1"
        :page="page"
        :total-pages="totalPages"
        :page-size="PAGE_SIZE"
        :total="total"
        noun="tons"
        @go="show"
      />
    </template>
    <ToneMaker @saved="showSaved" />
  </div>
</template>

<style scoped>
.saved {
  margin-bottom: 24px;
}

ul {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin: 16px 0;
  list-style: none;
}

li {
  display: grid;
  justify-items: center;
  gap: 8px;
}

.remove {
  border: 0;
  background: transparent;
  text-decoration: underline;
  cursor: pointer;
}
</style>
