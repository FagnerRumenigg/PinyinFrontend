<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import BookCover from '@/components/BookCover.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import { editionDetails, formatDate, volumeLabel } from '@/composables/copyDetails'
import { useCopy } from '@/composables/useCopy'
import { useEscapeKey } from '@/composables/useEscapeKey'
import { previousAddress } from '@/router/previous'
import { libraryLocation } from '@/router/search'

const route = useRoute()
const router = useRouter()
const id = Number(route.params.id)
const { copy, errorMessage, load } = useCopy(id)

// Going back to the library keeps the search that was open
const library = previousAddress(router, 'library') ?? libraryLocation()

const edition = computed(() => (copy.value ? editionDetails(copy.value) : []))
const series = computed(() =>
  [copy.value?.series, volumeLabel(copy.value?.volume ?? null)].filter(Boolean).join(' · '),
)

useEscapeKey(() => router.push(library))
load()
</script>

<template>
  <RouterLink :to="library" class="back">← Voltar à biblioteca</RouterLink>
  <h1>Detalhes do exemplar</h1>

  <LoadFailure v-if="errorMessage" :message="errorMessage" @retry="load" />
  <p v-else-if="!copy" role="status">Carregando…</p>
  <div v-else class="open-book">
    <div class="page cover-page">
      <BookCover
        :title="copy.title"
        :author="copy.authors.join(', ')"
        :publisher="copy.publisher ?? undefined"
        :volume="copy.volume"
        :color="copy.fallbackCoverColor"
      />
      <h2 class="title">{{ copy.title }}</h2>
      <p v-if="copy.authors.length" class="subtitle">{{ copy.authors.join(' · ') }}</p>
      <p class="badge">
        <AppIcon name="book" />
        No acervo
      </p>
      <p v-if="copy.acquiredOn" class="hint">Adquirido em {{ formatDate(copy.acquiredOn) }}</p>
    </div>

    <div class="page">
      <div class="actions">
        <button type="button" class="button primary" title="Em breve" disabled>
          <AppIcon name="people" />
          Emprestar
        </button>
        <RouterLink :to="{ name: 'edit-copy', params: { id } }" class="button">Editar</RouterLink>
      </div>

      <section v-if="edition.length">
        <h3>Sobre esta edição</h3>
        <dl>
          <template v-for="detail in edition" :key="detail.label">
            <dt>{{ detail.label }}</dt>
            <dd>{{ detail.value }}</dd>
          </template>
        </dl>
      </section>

      <section v-if="series">
        <h3>Série</h3>
        <p>{{ series }}</p>
      </section>

      <section v-if="copy.notes">
        <h3>Minhas observações</h3>
        <p class="notes">{{ copy.notes }}</p>
      </section>

      <button type="button" class="button remove" title="Em breve" disabled>
        Remover do acervo
      </button>
    </div>
  </div>
</template>

<style scoped>
.open-book {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  margin-top: 20px;
  border: 8px solid var(--color-wood);
  border-radius: 14px;
  background: var(--color-surface);
  overflow-wrap: anywhere;
}

.page {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 28px;
}

/* The fold in the middle of the book */
.cover-page {
  align-items: center;
  box-shadow: inset -14px 0 18px -16px rgb(0 0 0 / 55%);
  text-align: center;
}

.title {
  font-size: 1.9rem;
  line-height: 1.2;
}

.badge {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 16px;
  border: 1px solid var(--color-accent);
  border-radius: 999px;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
}

h3 {
  margin-bottom: 8px;
  border-bottom: 1px solid var(--color-accent);
  font-size: 1.25rem;
}

dl {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 4px 28px;
}

dt {
  color: var(--color-text-muted);
}

.notes {
  font-style: italic;
  white-space: pre-line;
}

.remove {
  align-self: flex-end;
  margin-top: auto;
}
</style>
