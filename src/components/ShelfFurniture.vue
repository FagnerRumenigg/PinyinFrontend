<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'

import { addShelfRow, takeOutOfShelf } from '@/api/shelvesApi'
import { leaveShelf } from '@/composables/bookExit'
import { rowLabel, rowReference, shelfSummary } from '@/composables/shelfLabels'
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
import RenameShelfRowDialog from './RenameShelfRowDialog.vue'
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
const renamedRow = ref<ShelfRow | null>(null)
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
  return row && { id: row.id, reference: rowReference(row), copyCount: row.copies.length }
}

function finishRename() {
  isRenaming.value = false
  emit('reload')
}

function finishRenameRow(renamed: ShelfDetail) {
  renamedRow.value = null
  emit('changed', renamed)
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
    <FormStatus :message="errorMessage" />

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

    <div ref="cabinet" class="cabinet">
      <div v-for="row in shelf.rows" :key="row.id" class="level">
        <div class="side">
          <h3>{{ rowLabel(row) }}</h3>
          <p class="count">{{ copyCountLabel(row.copies.length) }}</p>
          <ActionMenu :label="`Ações da ${rowReference(row)}`">
            <button type="button" @click="placeBooks(row.id)">Adicionar livros</button>
            <button type="button" @click="renamedRow = row">Nomear prateleira</button>
            <button v-if="shelf.rows.length > 1" type="button" @click="removedRowId = row.id">
              Remover prateleira
            </button>
          </ActionMenu>
        </div>
        <ShelfRowBooks
          :copies="row.copies"
          :face="face"
          :label="`Livros da ${rowReference(row)}`"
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
    <RenameShelfRowDialog
      v-if="renamedRow"
      :shelf-id="shelf.id"
      :row="renamedRow"
      @close="renamedRow = null"
      @saved="finishRenameRow"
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
/* The bar with the name of the bookcase, over the frame that holds the levels */
.heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  padding: 14px 22px;
  border-radius: var(--radius-surface) var(--radius-surface) 0 0;
  background: linear-gradient(
    104deg,
    var(--color-frame),
    var(--color-frame-light) 46%,
    var(--color-frame)
  );
  color: var(--color-frame-text);
  /* On the bar the focus is marked with the color of its text */
  --color-accent: var(--color-frame-text);
}

.about {
  min-width: 0;
  overflow-wrap: anywhere;
}

h2 {
  font-size: var(--text-title);
  line-height: 1.2;
}

.about p {
  font-size: var(--text-small);
}

/* The frame: a thin edge around the levels, which are apart from each other */
.cabinet {
  display: grid;
  gap: 6px;
  padding: 0 6px 6px;
  border-radius: 0 0 var(--radius-surface) var(--radius-surface);
  background: var(--color-frame);
  box-shadow: var(--shadow);
}

/* Each level has its name at the side and the books on a light back, over the plank */
.level {
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr);
  min-width: 0;
  background: linear-gradient(
    155deg,
    var(--color-shelf-back),
    color-mix(in srgb, var(--color-shelf-back) 88%, var(--color-plank))
  );
  box-shadow: inset 0 10px 17px -15px rgb(60 40 50 / 60%);
}

.side {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  padding: 20px 16px 14px;
  border-right: 1px solid var(--color-line);
  background: var(--color-shelf-side);
}

/* The name is the title of the level, not a label over it */
h3 {
  max-width: 100%;
  font-size: var(--text-title);
  line-height: 1.1;
  overflow-wrap: anywhere;
}

.count {
  color: var(--color-text-muted);
  font-size: var(--text-small);
}

.side :deep(.menu) {
  margin-top: auto;
}

/* The button is at the foot of the column, against the left edge: the menu opens up and to the right */
.side :deep(.actions) {
  top: auto;
  right: auto;
  bottom: calc(100% + 4px);
  left: 0;
  transform-origin: bottom left;
}

.add-row {
  margin-top: 16px;
}

/* A narrow window: the name goes above the books, on a line of its own */
@media (max-width: 860px) {
  .level {
    grid-template-columns: 1fr;
  }

  .side {
    flex-direction: row;
    align-items: center;
    padding: 10px 14px;
    border-right: 0;
    border-bottom: 1px solid var(--color-line);
  }

  .side :deep(.menu) {
    margin: 0 0 0 auto;
  }

  .side :deep(.actions) {
    top: calc(100% + 4px);
    right: 0;
    bottom: auto;
    left: auto;
    transform-origin: top right;
  }
}
</style>
