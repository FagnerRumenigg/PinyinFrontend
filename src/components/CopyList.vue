<script setup lang="ts">
import { nextTick } from 'vue'
import { RouterLink } from 'vue-router'

import { placeInColumn } from '@/composables/dropPlace'
import { useDragSort } from '@/composables/useDragSort'
import { bookTransitionName } from '@/composables/featuredBook'
import type { CopyListItem } from '@/types/copy'
import CopySpine from './CopySpine.vue'

const props = defineProps<{
  copies: CopyListItem[]
  /** In the order of the person, the rows can be moved */
  sortable?: boolean
}>()
const emit = defineEmits<{
  /** The index may be one before or one after the shown ones, in another page */
  move: [copyId: number, index: number]
  askPosition: [copyId: number]
}>()

const { draggedId, start, over, drop, end } = useDragSort(placeInColumn, (id, index) =>
  emit('move', id, index),
)

async function step(event: KeyboardEvent, id: number, direction: number) {
  if (!props.sortable) {
    return
  }
  event.preventDefault()
  const focused = event.target as HTMLElement
  emit('move', id, props.copies.findIndex((copy) => copy.id === id) + direction)
  // Moving an element in the page takes the focus from it
  await nextTick()
  focused.focus()
}

// What does not fit is counted
const VISIBLE_COLLECTIONS = 2

/** "Único" for a standalone work; nothing when the volume was not informed. */
function volume(copy: CopyListItem): string {
  if (copy.volume === null) {
    return ''
  }
  return copy.volume === 0 ? 'Único' : `Volume ${copy.volume}`
}
</script>

<template>
  <table>
    <thead>
      <tr>
        <th scope="col">Exemplar</th>
        <th scope="col">Série / volume</th>
        <th scope="col">Coleções</th>
        <th scope="col">Situação</th>
        <th scope="col"><span class="visually-hidden">Ações</span></th>
      </tr>
    </thead>
    <tbody @dragover="over" @drop="drop">
      <tr
        v-for="copy in copies"
        :key="copy.id"
        :draggable="sortable ? 'true' : undefined"
        :data-copy-id="copy.id"
        :class="{ sortable, dragged: copy.id === draggedId }"
        @dragstart="start($event, copy.id)"
        @dragend="end"
        @keydown.alt.up="step($event, copy.id, -1)"
        @keydown.alt.down="step($event, copy.id, 1)"
      >
        <td>
          <div class="work">
            <CopySpine
              class="spine"
              :copy="copy"
              :style="{ viewTransitionName: bookTransitionName(copy.id) }"
            />
            <div>
              <p class="title">{{ copy.title }}</p>
              <p v-if="copy.authors.length" class="authors">{{ copy.authors.join(' · ') }}</p>
            </div>
          </div>
        </td>
        <td :class="{ blank: !copy.series && !volume(copy) }">
          <p v-if="copy.series">{{ copy.series }}</p>
          <p v-if="volume(copy)" class="volume">{{ volume(copy) }}</p>
          <p v-if="!copy.series && !volume(copy)" class="volume">—</p>
        </td>
        <td :class="{ blank: !copy.collections.length }">
          <ul class="tags">
            <li
              v-for="collection in copy.collections.slice(0, VISIBLE_COLLECTIONS)"
              :key="collection.id"
            >
              {{ collection.name }}
            </li>
            <li v-if="copy.collections.length > VISIBLE_COLLECTIONS">
              +{{ copy.collections.length - VISIBLE_COLLECTIONS }}
            </li>
          </ul>
          <p v-if="!copy.collections.length" class="volume">—</p>
        </td>
        <td>
          <span class="situation" :class="{ lent: copy.lent }">
            {{ copy.lent ? 'Emprestado' : 'No acervo' }}
          </span>
        </td>
        <td class="action">
          <button
            v-if="sortable"
            type="button"
            class="button"
            :aria-label="`Mover ${copy.title}`"
            @click="emit('askPosition', copy.id)"
          >
            Mover
          </button>
          <RouterLink
            :to="{ name: 'copy', params: { id: copy.id } }"
            class="button"
            :aria-label="`Ver detalhes de ${copy.title}`"
          >
            Ver detalhes
          </RouterLink>
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
.sortable {
  cursor: grab;
}

.dragged {
  opacity: 0.4;
}

.action .button + .button {
  margin-left: 8px;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  overflow-wrap: anywhere;
}

th,
td {
  padding: 12px 14px;
  border-bottom: 1px solid var(--color-accent);
}

/* A long title may break anywhere; the names of the columns and the volume never do */
th {
  overflow-wrap: normal;
}

.work {
  display: flex;
  align-items: center;
  gap: 16px;
}

/* A small cover: its color is the one of the shelf */
.spine {
  flex: none;
  width: 40px;
  height: 60px;
  border-radius: 3px;
  box-shadow: inset 4px 0 0 rgb(255 255 255 / 18%);
}

.title {
  font-size: 1.2rem;
  font-weight: 700;
}

.authors,
.volume {
  color: var(--color-text-muted);
}

.volume {
  white-space: nowrap;
}

.tags {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  list-style: none;
}

.tags li,
.situation {
  padding: 2px 12px;
  overflow-wrap: normal;
  border: 1px solid var(--color-accent);
  border-radius: 999px;
}

/* The lent ones stand out by the stronger border, not by a color alone */
.situation {
  display: inline-block;
  white-space: nowrap;
}

.situation.lent {
  border-color: var(--color-text);
  font-weight: 700;
}

.action {
  text-align: right;
  white-space: nowrap;
}

/* In a narrow window the columns do not fit: each book takes a line for its title and one for the rest */
@media (max-width: 1100px) {
  thead,
  .blank {
    display: none;
  }

  table,
  tbody {
    display: block;
  }

  tr {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    padding: 8px 0;
    border-bottom: 1px solid var(--color-accent);
  }

  td {
    padding: 6px 14px;
    border: 0;
  }

  td:first-child {
    flex-basis: 100%;
  }

  .action {
    margin-left: auto;
  }
}
</style>
