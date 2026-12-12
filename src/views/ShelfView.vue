<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { addShelfRow, getShelf, takeOutOfShelf } from '@/api/shelvesApi'
import ActionMenu from '@/components/ActionMenu.vue'
import AppIcon from '@/components/AppIcon.vue'
import DeleteShelfDialog from '@/components/DeleteShelfDialog.vue'
import DeleteShelfRowDialog from '@/components/DeleteShelfRowDialog.vue'
import FormStatus from '@/components/FormStatus.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import ShelfDialog from '@/components/ShelfDialog.vue'
import ShelfRowBooks from '@/components/ShelfRowBooks.vue'
import { rowLabel, shelfSummary } from '@/composables/shelfLabels'
import { useLoaded } from '@/composables/useLoaded'
import { useNotice } from '@/composables/useNotice'
import { useSubmission } from '@/composables/useSubmission'
import type { CopySummary } from '@/types/copy'
import type { ShelfDetail } from '@/types/shelf'

const route = useRoute()
const router = useRouter()
const id = Number(route.params.id)
const { notify } = useNotice()

const { value: shelf, errorMessage: loadError, load } = useLoaded(() => getShelf(id))
const chosenRowId = ref<number | null>(Number(route.query.prateleira) || null)

/** The tab the user chose, or the first one while the chosen one does not exist. */
const activeRow = computed(() => {
  const rows = shelf.value?.rows ?? []
  return rows.find((row) => row.id === chosenRowId.value) ?? rows[0] ?? null
})
const copyCount = computed(
  () => shelf.value?.rows.reduce((total, row) => total + row.copies.length, 0) ?? 0,
)

const isRenaming = ref(false)
const isDeleting = ref(false)
const isRemovingRow = ref(false)

const { errorMessage: changeError, submit: change } = useSubmission(
  (action: () => Promise<ShelfDetail>) => action(),
)

/** Shows what the back-end answered; the answer is the whole shelf. */
function show(answer: ShelfDetail) {
  shelf.value = answer
}

async function addRow() {
  const answer = await change(() => addShelfRow(id))
  if (answer) {
    show(answer)
    chosenRowId.value = answer.rows[answer.rows.length - 1]?.id ?? null
  }
}

async function takeOut(copy: CopySummary) {
  const answer = await change(() => takeOutOfShelf(id, [copy.id]))
  if (answer) {
    show(answer)
    notify(`“${copy.title}” saiu da estante e está em “Sem estante”.`)
  }
}

async function finishRename() {
  isRenaming.value = false
  await load()
}

async function finishRemoveRow() {
  isRemovingRow.value = false
  chosenRowId.value = null
  await load()
}

async function finishDelete() {
  const name = shelf.value?.name
  isDeleting.value = false
  await router.push({ name: 'shelves' })
  notify(`A estante “${name}” foi excluída.`)
}

function placeLocation() {
  return {
    name: 'shelf-place',
    query: { estante: id, prateleira: activeRow.value?.id },
  }
}

load()
</script>

<template>
  <RouterLink :to="{ name: 'shelves' }" class="back">← Voltar às estantes</RouterLink>

  <LoadFailure v-if="loadError" :message="loadError" @retry="load" />
  <p v-else-if="!shelf" role="status">Carregando…</p>
  <section v-else>
    <div class="heading">
      <div class="about">
        <h1 class="with-icon"><AppIcon name="shelf" /> {{ shelf.name }}</h1>
        <p>{{ shelfSummary(shelf.rows.length, copyCount) }}</p>
      </div>
      <div class="actions">
        <button type="button" class="button" @click="isRenaming = true">Renomear estante</button>
        <RouterLink :to="placeLocation()" class="button primary">
          <AppIcon name="plus" />
          Adicionar livros
        </RouterLink>
        <ActionMenu label="Mais ações da estante">
          <button type="button" @click="isDeleting = true">Excluir estante</button>
        </ActionMenu>
      </div>
    </div>

    <FormStatus :message="changeError" />

    <div class="tabs" role="tablist" aria-label="Prateleiras">
      <button
        v-for="row in shelf.rows"
        :id="`row-tab-${row.id}`"
        :key="row.id"
        type="button"
        role="tab"
        class="tab"
        :aria-selected="row.id === activeRow?.id"
        :aria-controls="`row-panel-${row.id}`"
        @click="chosenRowId = row.id"
      >
        {{ rowLabel(row.position) }}
      </button>
      <button type="button" class="tab add" aria-label="Adicionar prateleira" @click="addRow">
        <AppIcon name="plus" />
      </button>
    </div>

    <div
      v-if="activeRow"
      :id="`row-panel-${activeRow.id}`"
      role="tabpanel"
      :aria-labelledby="`row-tab-${activeRow.id}`"
    >
      <ShelfRowBooks
        :copies="activeRow.copies"
        :label="`Livros da ${rowLabel(activeRow.position).toLowerCase()}`"
        @take-out="takeOut"
      />
      <div class="row-tools">
        <p class="tip">
          {{ activeRow.copies.length ? 'Role para o lado para ver todos os livros.' : '' }}
        </p>
        <button
          v-if="shelf.rows.length > 1"
          type="button"
          class="button"
          @click="isRemovingRow = true"
        >
          Remover esta prateleira
        </button>
      </div>
    </div>

    <ShelfDialog
      v-if="isRenaming"
      :shelf="shelf"
      @close="isRenaming = false"
      @saved="finishRename"
    />
    <DeleteShelfDialog
      v-if="isDeleting"
      :shelf="shelf"
      @close="isDeleting = false"
      @deleted="finishDelete"
    />
    <DeleteShelfRowDialog
      v-if="isRemovingRow && activeRow"
      :shelf-id="id"
      :row="{
        id: activeRow.id,
        label: rowLabel(activeRow.position),
        copyCount: activeRow.copies.length,
      }"
      @close="isRemovingRow = false"
      @deleted="finishRemoveRow"
    />
  </section>
</template>

<style scoped>
.heading,
.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}

.heading {
  justify-content: space-between;
}

.about {
  min-width: 0;
  overflow-wrap: anywhere;
}

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 20px;
  border-bottom: 2px solid var(--color-wood);
}

.tab {
  padding: 8px 18px;
  border: 1px solid var(--color-accent);
  border-bottom: 0;
  border-radius: 10px 10px 0 0;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}

.tab[aria-selected='true'] {
  background: var(--color-wood);
  color: var(--color-surface);
  font-weight: 700;
}

.add {
  display: inline-flex;
  align-items: center;
}

.row-tools {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
}

.tip {
  font-style: italic;
}
</style>
