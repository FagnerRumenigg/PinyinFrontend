<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'

import { addShelfRow, takeOutOfShelf } from '@/api/shelvesApi'
import { leaveShelf } from '@/composables/bookExit'
import { rowLabel, shelfSummary } from '@/composables/shelfLabels'
import type { BookFace } from '@/composables/useBookFace'
import { useEdgeScroll } from '@/composables/useEdgeScroll'
import { useNotice } from '@/composables/useNotice'
import { useShelfArrangement } from '@/composables/useShelfArrangement'
import { copyCountLabel } from '@/composables/collectionLabels'
import { useSubmission } from '@/composables/useSubmission'
import type { CopySummary } from '@/types/copy'
import type { ShelfDetail, ShelfRow } from '@/types/shelf'

import ActionMenu from './ActionMenu.vue'
import ButtonContent from './ButtonContent.vue'
import BookActions from './BookActions.vue'
import DeleteShelfDialog from './DeleteShelfDialog.vue'
import DeleteShelfRowDialog from './DeleteShelfRowDialog.vue'
import FormStatus from './FormStatus.vue'
import OrganizeShelfDialog from './OrganizeShelfDialog.vue'
import ShelfDialog from './ShelfDialog.vue'
import ShelfRowBooks from './ShelfRowBooks.vue'

/** A piece of furniture: every level on view at once, one above the other. */
const props = defineProps<{ shelf: ShelfDetail; face: BookFace }>()
const emit = defineEmits<{ changed: [shelf: ShelfDetail]; reload: []; deleted: [name: string] }>()

const router = useRouter()
const { notify } = useNotice()
const isRenaming = ref(false)
const isDeleting = ref(false)
const removedRowId = ref<number | null>(null)
const isOrganizing = ref(false)
const cabinet = useTemplateRef('cabinet')
const bookActions = useTemplateRef('bookActions')

const { errorMessage, submit } = useSubmission((action: () => Promise<ShelfDetail>) => action())

async function change(action: () => Promise<ShelfDetail>) {
  const answer = await submit(action)
  if (answer) {
    emit('changed', answer)
  }
  return answer
}

/** A refused arrangement means the screen is outdated: it is loaded again. */
async function arrange(action: () => Promise<ShelfDetail>) {
  if (!(await change(action))) {
    emit('reload')
  }
}

const { draggedId, dropAt, step, setPileStart } = useShelfArrangement(() => props.shelf, arrange)

useEdgeScroll(() => draggedId.value !== null)

/** The first book of a level already begins a pile, with nothing to join on its left. */
function openMenu(row: ShelfRow, copy: CopySummary, x: number, y: number) {
  const canPile = props.face === 'pile' && row.copies[0]?.id !== copy.id
  bookActions.value?.open(copy, x, y, canPile ? (copy.startsPile ? 'join' : 'split') : undefined)
}

function finishOrganize(organized: ShelfDetail) {
  isOrganizing.value = false
  emit('changed', organized)
  notify(`A estante “${organized.name}” foi organizada.`)
}

const addRow = () => change(() => addShelfRow(props.shelf.id))

function bookOnScreen(copyId: number) {
  return cabinet.value?.querySelector<HTMLElement>(`[data-copy-id="${copyId}"]`) ?? null
}

/** The shelf changes only after the book has left it. */
async function takeOut(copy: CopySummary) {
  const answer = await submit(() => takeOutOfShelf(props.shelf.id, [copy.id]))
  if (answer) {
    await leaveShelf(bookOnScreen(copy.id), 'takeout')
    emit('changed', answer)
    notify(`“${copy.title}” saiu da estante e está em “Sem estante”.`)
  }
}

async function removed(copy: CopySummary) {
  await leaveShelf(bookOnScreen(copy.id), 'removal')
  emit('reload')
}

function placeBooks(rowId: number) {
  return router.push({ name: 'shelf-place', query: { estante: props.shelf.id, prateleira: rowId } })
}

function copyCount() {
  return props.shelf.rows.reduce((total, row) => total + row.copies.length, 0)
}

function rowToRemove() {
  const row = props.shelf.rows.find((candidate) => candidate.id === removedRowId.value)
  return row && { id: row.id, label: rowLabel(row.position), copyCount: row.copies.length }
}

function finishRename() {
  isRenaming.value = false
  emit('reload')
}

function finishRemoveRow() {
  removedRowId.value = null
  emit('reload')
}

function finishDelete() {
  isDeleting.value = false
  emit('deleted', props.shelf.name)
}
</script>

<template>
  <section class="furniture" :aria-label="`Estante ${shelf.name}`">
    <div class="heading">
      <div class="about">
        <h2>{{ shelf.name }}</h2>
        <p>{{ shelfSummary(shelf.rows.length, copyCount()) }}</p>
      </div>
      <ActionMenu :label="`Ações da estante ${shelf.name}`">
        <button v-if="copyCount() > 1" type="button" @click="isOrganizing = true">
          Organizar automaticamente
        </button>
        <button type="button" @click="isRenaming = true">Renomear estante</button>
        <button type="button" @click="isDeleting = true">Excluir estante</button>
      </ActionMenu>
    </div>

    <FormStatus :message="errorMessage" />

    <div ref="cabinet" class="cabinet">
      <div v-for="row in shelf.rows" :key="row.id" class="level">
        <div class="level-bar">
          <h3>{{ rowLabel(row.position) }} · {{ copyCountLabel(row.copies.length) }}</h3>
          <ActionMenu :label="`Ações da ${rowLabel(row.position).toLowerCase()}`">
            <button type="button" @click="placeBooks(row.id)">Adicionar livros</button>
            <button v-if="shelf.rows.length > 1" type="button" @click="removedRowId = row.id">
              Remover prateleira
            </button>
          </ActionMenu>
        </div>
        <ShelfRowBooks
          :copies="row.copies"
          :face="face"
          :label="`Livros da ${rowLabel(row.position).toLowerCase()}`"
          :dragged-id="draggedId"
          @drag-start="draggedId = $event.id"
          @drag-end="draggedId = null"
          @drop-at="dropAt(row, $event)"
          @step="(copy, delta) => step(row, copy, delta, cabinet)"
          @menu="(copy, x, y) => openMenu(row, copy, x, y)"
          @take-out="takeOut"
        />
      </div>
    </div>

    <button type="button" class="button add-row" @click="addRow">
      <ButtonContent icon="newRow" label="Adicionar prateleira" />
    </button>

    <ShelfDialog
      v-if="isRenaming"
      :shelf="shelf"
      @close="isRenaming = false"
      @saved="finishRename"
    />
    <BookActions
      ref="bookActions"
      :shelf-id="shelf.id"
      @take-out="takeOut"
      @changed="emit('reload')"
      @removed="removed"
      @pile="setPileStart"
    />
    <OrganizeShelfDialog
      v-if="isOrganizing"
      :shelf="shelf"
      @close="isOrganizing = false"
      @organized="finishOrganize"
    />
    <DeleteShelfDialog
      v-if="isDeleting"
      :shelf="shelf"
      @close="isDeleting = false"
      @deleted="finishDelete"
    />
    <DeleteShelfRowDialog
      v-if="rowToRemove()"
      :shelf-id="shelf.id"
      :row="rowToRemove()!"
      @close="removedRowId = null"
      @deleted="finishRemoveRow"
    />
  </section>
</template>

<style scoped>
.heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
}

.about {
  min-width: 0;
  overflow-wrap: anywhere;
}

h2 {
  font-size: var(--text-title);
  line-height: 1.2;
}

/* The piece of furniture: two sides, a top and a back, around the levels */
.cabinet {
  margin-top: 14px;
  padding: 18px 18px 0;
  border: 16px solid var(--color-wood);
  border-bottom-width: 0;
  border-radius: 10px 10px 0 0;
  background: rgb(0 0 0 / 22%);
  box-shadow: inset 0 0 24px rgb(0 0 0 / 35%);
}

/* The name of the level and its menu stay above the books, never over them */
.level-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

h3 {
  font-size: var(--text-body);
  font-weight: 700;
}

.add-row {
  margin-top: 16px;
}
</style>
