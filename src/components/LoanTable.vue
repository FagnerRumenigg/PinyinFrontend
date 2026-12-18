<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { formatDate, volumeLabel } from '@/composables/copyDetails'
import { OUTCOME_LABELS, STATUS_LABELS } from '@/composables/loanLabels'
import type { CopySummary } from '@/types/copy'
import type { LoanedCopy } from '@/types/loan'
import CopySpine from './CopySpine.vue'
import EditionTag from './EditionTag.vue'

defineProps<{ loans: LoanedCopy[]; isHistory: boolean }>()
defineEmits<{ giveBack: [loaned: LoanedCopy] }>()

/** The volume in the series when there is one, otherwise who wrote it. */
function about(copy: CopySummary): string {
  const series = [copy.series, volumeLabel(copy.volume)].filter(Boolean).join(' · ')
  return series || copy.authors.join(' · ') || 'Autor não informado'
}
</script>

<template>
  <table class="stacking">
    <thead>
      <tr>
        <th scope="col">Exemplar</th>
        <th scope="col">Para quem</th>
        <th scope="col">Emprestado em</th>
        <th scope="col">{{ isHistory ? 'Encerrado em' : 'Devolução prevista' }}</th>
        <th scope="col">Situação</th>
        <th scope="col"><span class="visually-hidden">Ações</span></th>
      </tr>
    </thead>
    <tbody>
      <!-- A copy can be several times in the history -->
      <tr v-for="(loaned, index) in loans" :key="`${loaned.copy.id}-${index}`">
        <td>
          <div class="work">
            <CopySpine class="spine" :copy="loaned.copy" />
            <div>
              <p class="title">{{ loaned.copy.title }}</p>
              <EditionTag :name="loaned.copy.editionName" />
              <p class="muted">{{ about(loaned.copy) }}</p>
            </div>
          </div>
        </td>
        <td data-label="Para quem">{{ loaned.loan.recipient }}</td>
        <td class="date" data-label="Emprestado em">{{ formatDate(loaned.loan.lentOn) }}</td>
        <td v-if="isHistory" class="date" data-label="Encerrado em">
          {{ formatDate(loaned.loan.closedOn!) }}
        </td>
        <td v-else class="date" data-label="Devolução prevista">
          {{ loaned.loan.dueOn ? formatDate(loaned.loan.dueOn) : '—' }}
        </td>
        <td>
          <span
            class="badge"
            :class="{
              warning: loaned.loan.status === 'OVERDUE' || loaned.loan.outcome === 'NOT_RETURNED',
            }"
          >
            {{
              isHistory ? OUTCOME_LABELS[loaned.loan.outcome!] : STATUS_LABELS[loaned.loan.status!]
            }}
          </span>
        </td>
        <td class="actions">
          <RouterLink
            v-if="isHistory"
            :to="{ name: 'copy', params: { id: loaned.copy.id } }"
            class="button"
            :aria-label="`Ver detalhes de ${loaned.copy.title}`"
          >
            Ver detalhes
          </RouterLink>
          <button
            v-else
            type="button"
            class="button"
            :aria-label="`Registrar devolução de ${loaned.copy.title}`"
            @click="$emit('giveBack', loaned)"
          >
            Registrar devolução
          </button>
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
  overflow-wrap: break-word;
}

th,
td {
  padding: 12px 6px;
  border-bottom: 1px solid var(--color-line);
}

.work {
  display: flex;
  align-items: center;
  gap: 14px;
}

/* Keeps the column wide enough for the words of a title */
.work > div {
  min-width: 8em;
}

.spine {
  flex: none;
  width: 40px;
  height: 60px;
  border-radius: 3px;
  box-shadow: inset 4px 0 0 rgb(255 255 255 / 18%);
}

.title {
  overflow-wrap: anywhere;
  font-size: var(--text-large);
  font-weight: 700;
}

.muted {
  color: var(--color-text-muted);
}

.date,
.badge {
  white-space: nowrap;
}

.badge {
  display: inline-block;
  padding: 2px 14px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-control);
}

.warning {
  border-color: var(--color-error);
  color: var(--color-error);
  font-weight: 700;
}

.actions {
  text-align: right;
}
</style>
