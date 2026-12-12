<script setup lang="ts">
import { shallowRef } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import { listCopies } from '@/api/copiesApi'
import { listShelves } from '@/api/shelvesApi'
import AppIcon from '@/components/AppIcon.vue'
import DeleteShelfDialog from '@/components/DeleteShelfDialog.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import ShelfCard from '@/components/ShelfCard.vue'
import ShelfDialog from '@/components/ShelfDialog.vue'
import { copyCountLabel } from '@/composables/collectionLabels'
import { useLoaded } from '@/composables/useLoaded'
import { useNotice } from '@/composables/useNotice'
import type { Shelf, ShelfDetail } from '@/types/shelf'

const router = useRouter()
const { notify } = useNotice()
const { value: shelves, errorMessage, load } = useLoaded(listShelves)
const { value: unplaced, load: loadUnplaced } = useLoaded(async () => {
  const page = await listCopies(0, '', { sort: 'TITLE', size: 1, unplaced: true })
  return page.totalElements
})

const isCreating = shallowRef(false)
const renamed = shallowRef<Shelf | null>(null)
const deleted = shallowRef<Shelf | null>(null)

function openCreated(shelf: ShelfDetail) {
  isCreating.value = false
  router.push({ name: 'shelf', params: { id: shelf.id } })
}

async function finishRename() {
  renamed.value = null
  await load()
}

async function finishDelete() {
  const name = deleted.value?.name
  deleted.value = null
  notify(`A estante “${name}” foi excluída.`)
  await Promise.all([load(), loadUnplaced()])
}

load()
loadUnplaced()
</script>

<template>
  <section>
    <div class="heading">
      <div>
        <h1 class="with-icon"><AppIcon name="shelf" /> Estantes</h1>
        <p class="subtitle">Os móveis da sua casa, com os livros em cada prateleira.</p>
      </div>
      <button type="button" class="button" @click="isCreating = true">
        <AppIcon name="plus" />
        Criar estante
      </button>
    </div>

    <LoadFailure v-if="errorMessage" :message="errorMessage" @retry="load" />
    <p v-else-if="!shelves" role="status">Carregando…</p>
    <template v-else>
      <p v-if="!shelves.length" class="card" role="status">Você ainda não criou nenhuma estante.</p>
      <ul v-else class="shelves">
        <ShelfCard
          v-for="shelf in shelves"
          :key="shelf.id"
          :shelf="shelf"
          @rename="renamed = shelf"
          @delete="deleted = shelf"
        />
      </ul>

      <p v-if="unplaced !== null" class="card unplaced">
        <span>
          <strong>Sem estante:</strong>
          {{ copyCountLabel(unplaced) }}
        </span>
        <RouterLink v-if="shelves.length && unplaced" :to="{ name: 'shelf-place' }" class="button">
          Colocar em uma estante
        </RouterLink>
      </p>
    </template>

    <p class="footnote">Um livro fica em uma única estante por vez.</p>

    <ShelfDialog v-if="isCreating" @close="isCreating = false" @saved="openCreated" />
    <ShelfDialog v-if="renamed" :shelf="renamed" @close="renamed = null" @saved="finishRename" />
    <DeleteShelfDialog
      v-if="deleted"
      :shelf="deleted"
      @close="deleted = null"
      @deleted="finishDelete"
    />
  </section>
</template>

<style scoped>
.heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.shelves {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr));
  gap: 16px;
  margin-top: 20px;
  list-style: none;
}

.unplaced {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 20px;
}
</style>
