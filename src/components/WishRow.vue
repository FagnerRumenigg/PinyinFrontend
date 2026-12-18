<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { openLink } from '@/composables/openLink'
import { editionLabel } from '@/composables/wishLabels'
import type { Wish } from '@/types/wish'

import ActionMenu from './ActionMenu.vue'
import BookCover from './BookCover.vue'

defineProps<{ wish: Wish; isBusy: boolean }>()
defineEmits<{ abandon: []; resume: []; remove: [] }>()
</script>

<template>
  <li>
    <BookCover :title="wish.title" :color="wish.fallbackCoverColor" aria-hidden="true" />

    <div class="about">
      <h2>{{ wish.title }}</h2>
      <p v-if="wish.authors.length" class="authors">{{ wish.authors.join(' · ') }}</p>
      <div class="details">
        <span class="edition">{{ editionLabel(wish.desiredEdition) }}</span>
        <p v-if="wish.note" class="note">{{ wish.note }}</p>
        <a v-if="wish.link" :href="wish.link" @click.prevent="openLink(wish.link)">
          Ver link salvo ↗
        </a>
      </div>
    </div>

    <div class="actions">
      <template v-if="wish.status === 'PENDING'">
        <RouterLink :to="{ name: 'wish-acquire', params: { id: wish.id } }" class="button primary">
          Já adquiri
        </RouterLink>
        <ActionMenu :label="`Mais ações para ${wish.title}`">
          <RouterLink
            :to="{ name: 'wish-edit', params: { id: wish.id } }"
            custom
            v-slot="{ navigate }"
          >
            <button type="button" @click="navigate">Editar desejo</button>
          </RouterLink>
          <button type="button" :disabled="isBusy" @click="$emit('abandon')">Desistir</button>
        </ActionMenu>
      </template>
      <ActionMenu v-else-if="wish.status === 'ABANDONED'" :label="`Mais ações para ${wish.title}`">
        <button type="button" :disabled="isBusy" @click="$emit('resume')">Voltar a desejar</button>
        <button type="button" @click="$emit('remove')">Excluir desejo</button>
      </ActionMenu>
      <RouterLink
        v-else-if="wish.copyId"
        :to="{ name: 'copy', params: { id: wish.copyId } }"
        class="button"
      >
        Ver exemplar
      </RouterLink>
    </div>
  </li>
</template>

<style scoped>
li {
  --cover-width: 100px;

  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 28px;
  align-items: center;
  padding: 14px 0;
}

li + li {
  border-top: 1px solid var(--color-line);
}

.about {
  display: grid;
  gap: 6px;
  overflow-wrap: anywhere;
}

h2 {
  font-size: var(--text-title);
  line-height: 1.25;
}

.authors,
.note {
  font-style: italic;
}

.details {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  align-items: center;
  margin-top: 8px;
}

.edition {
  padding: 2px 16px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-control);
  white-space: nowrap;
}

a:not(.button) {
  color: var(--color-text);
}

.actions {
  display: flex;
  gap: 12px;
  align-items: center;
}
</style>
