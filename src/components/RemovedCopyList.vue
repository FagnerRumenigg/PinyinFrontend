<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { formatDate } from '@/composables/copyDetails'
import { REASON_LABELS } from '@/composables/removalLabels'
import type { RemovedCopy } from '@/types/removal'
import CopySpine from './CopySpine.vue'
import EditionTag from './EditionTag.vue'

defineProps<{ removals: RemovedCopy[]; isRestoring: boolean }>()
defineEmits<{ restore: [removed: RemovedCopy] }>()
</script>

<template>
  <table class="stacking">
    <thead>
      <tr>
        <th scope="col">Exemplar</th>
        <th scope="col">Data da saída</th>
        <th scope="col">Motivo</th>
        <th scope="col"><span class="visually-hidden">Ações</span></th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="removed in removals" :key="removed.copy.id">
        <td>
          <div class="work">
            <CopySpine class="spine" :copy="removed.copy" />
            <div>
              <p class="title">{{ removed.copy.title }}</p>
              <EditionTag :name="removed.copy.editionName" />
              <p class="muted">
                {{ removed.copy.authors.join(' · ') || 'Autor não informado' }}
              </p>
            </div>
          </div>
        </td>
        <td class="date" data-label="Saída">{{ formatDate(removed.removal.removedOn) }}</td>
        <td>
          <p v-if="removed.removal.reason" class="reason">
            {{ REASON_LABELS[removed.removal.reason] }}
          </p>
          <p v-else class="muted">Não informado</p>
          <p v-if="removed.removal.note" class="muted note">{{ removed.removal.note }}</p>
        </td>
        <td class="actions">
          <button
            type="button"
            class="button"
            :disabled="isRestoring"
            :aria-label="`Restaurar ${removed.copy.title}`"
            @click="$emit('restore', removed)"
          >
            Restaurar exemplar
          </button>
          <RouterLink
            :to="{ name: 'copy', params: { id: removed.copy.id } }"
            class="button"
            :aria-label="`Ver detalhes de ${removed.copy.title}`"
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
  border-bottom: 1px solid var(--color-line);
}

.work {
  display: flex;
  align-items: center;
  gap: 16px;
}

/* Keeps the column wide enough for the words of a title */
.work > div {
  min-width: 9em;
}

.spine {
  flex: none;
  width: 40px;
  height: 60px;
  border-radius: 3px;
  box-shadow: inset 4px 0 0 rgb(255 255 255 / 18%);
}

.title {
  font-size: var(--text-large);
  font-weight: 700;
}

.date {
  white-space: nowrap;
}

.muted {
  color: var(--color-text-muted);
}

.note {
  font-style: italic;
}

.reason {
  display: inline-block;
  overflow-wrap: normal;
  padding: 2px 14px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-control);
}

.actions {
  text-align: right;
}

.actions .button {
  margin: 4px 0 4px 8px;
  white-space: nowrap;
}
</style>
