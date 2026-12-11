<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { bookTransitionName } from '@/composables/featuredBook'
import type { CopyListItem } from '@/types/copy'
import CopySpine from './CopySpine.vue'

defineProps<{ copies: CopyListItem[] }>()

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
    <tbody>
      <tr v-for="copy in copies" :key="copy.id">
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
        <td>
          <p v-if="copy.series">{{ copy.series }}</p>
          <p v-if="volume(copy)" class="volume">{{ volume(copy) }}</p>
          <p v-if="!copy.series && !volume(copy)" class="volume">—</p>
        </td>
        <td>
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
</style>
