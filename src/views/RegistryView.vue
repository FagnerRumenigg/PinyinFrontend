<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import { listRegistry } from '@/api/registryApi'
import AppIcon from '@/components/AppIcon.vue'
import ButtonContent from '@/components/ButtonContent.vue'
import DeleteEntryDialog from '@/components/DeleteEntryDialog.vue'
import EditionTag from '@/components/EditionTag.vue'
import ErrorNotice from '@/components/ErrorNotice.vue'
import ListPagination from '@/components/ListPagination.vue'
import RenameEntryDialog from '@/components/RenameEntryDialog.vue'
import SeriesEditDialog from '@/components/SeriesEditDialog.vue'
import { describeEntry, entryLabel, REGISTRY_TABS } from '@/composables/registryTabs'
import { useNotice } from '@/composables/useNotice'
import { useNumberedPages } from '@/composables/useNumberedPages'
import { useTypedTerm } from '@/composables/useTypedTerm'
import type { RegistryEntry, SeriesSummary } from '@/types/registry'

const PAGE_SIZE = 10

const route = useRoute()
const { notify } = useNotice()

const tab = computed(
  () => REGISTRY_TABS.find(({ slug }) => slug === route.query.aba) ?? REGISTRY_TABS[0]!,
)
const searched = ref('')
const { term, searchAfterPause, follow } = useTypedTerm((typed) => {
  searched.value = typed.trim()
})

const {
  items: entries,
  total,
  totalPages,
  isLoading,
  errorMessage,
  page,
  show,
} = useNumberedPages<RegistryEntry>((index) =>
  listRegistry(tab.value.kind, { page: index, query: searched.value, size: PAGE_SIZE }),
)

const edited = shallowRef<RegistryEntry | null>(null)
const removed = shallowRef<RegistryEntry | null>(null)

async function reload() {
  await show(page.value)
  // Taking away the last one of a page goes back to the one before
  if (page.value > 1 && !entries.value.length && !errorMessage.value) {
    await show(page.value - 1)
  }
}

async function finishEdition(name: string) {
  edited.value = null
  notify(`“${name}” foi salvo.`)
  await reload()
}

async function finishDeletion() {
  notify(`“${entryLabel(removed.value!)}” foi excluído.`)
  removed.value = null
  await reload()
}

watch(
  () => tab.value.kind,
  () => {
    // Each tab has its own names to search
    searched.value = ''
    follow('')
  },
)
watch([() => tab.value.kind, searched], () => show(1), { immediate: true })
</script>

<template>
  <section>
    <h1 class="with-icon"><AppIcon name="list" /> Cadastros</h1>
    <p class="subtitle">As séries, os autores e as pessoas dos seus livros e empréstimos.</p>

    <nav class="tabs" aria-label="O que cadastrar">
      <RouterLink
        v-for="{ kind, slug, label } in REGISTRY_TABS"
        :key="kind"
        :to="{ name: 'registry', query: { aba: slug } }"
        :class="{ active: kind === tab.kind }"
        :aria-current="kind === tab.kind ? 'true' : undefined"
      >
        {{ label }}
      </RouterLink>
    </nav>

    <div class="field search">
      <label for="registry-search" class="visually-hidden">Pesquisar {{ tab.noun }}</label>
      <input
        id="registry-search"
        v-model="term"
        type="search"
        :placeholder="`Pesquisar ${tab.noun}`"
        @input="searchAfterPause"
      />
    </div>

    <ul v-if="entries.length" class="entries">
      <li v-for="entry in entries" :key="entryLabel(entry)">
        <span class="text">
          <span class="name">
            {{ entry.name }}
            <EditionTag :name="'editionName' in entry ? entry.editionName : null" />
          </span>
          <span class="detail">{{ describeEntry(tab.kind, entry) }}</span>
        </span>
        <button
          type="button"
          class="button"
          :aria-label="`Editar ${entryLabel(entry)}`"
          @click="edited = entry"
        >
          <ButtonContent icon="edit" label="Editar" />
        </button>
        <button
          type="button"
          class="button"
          :aria-label="`Excluir ${entryLabel(entry)}`"
          @click="removed = entry"
        >
          <ButtonContent icon="trash" label="Excluir" />
        </button>
      </li>
    </ul>

    <p v-if="isLoading" role="status">Carregando…</p>
    <template v-else-if="errorMessage">
      <ErrorNotice>
        <p>{{ errorMessage }}</p>
      </ErrorNotice>
      <button type="button" class="button" @click="reload">Tentar novamente</button>
    </template>
    <p v-else-if="!entries.length" role="status">{{ tab.emptyMessage }}</p>

    <ListPagination
      v-if="total"
      :page="page"
      :total-pages="totalPages"
      :page-size="PAGE_SIZE"
      :total="total"
      :noun="tab.noun"
      @go="show"
    />

    <template v-if="edited">
      <SeriesEditDialog
        v-if="tab.kind === 'series'"
        :series="edited as SeriesSummary"
        @close="edited = null"
        @saved="finishEdition"
      />
      <RenameEntryDialog
        v-else
        :kind="tab.kind"
        :name="edited.name"
        @close="edited = null"
        @saved="finishEdition"
      />
    </template>
    <DeleteEntryDialog
      v-if="removed"
      :kind="tab.kind"
      :entry="removed"
      @close="removed = null"
      @deleted="finishDeletion"
    />
  </section>
</template>

<style scoped>
.search {
  max-width: 420px;
  margin: 18px 0;
}

.entries {
  border: 1px solid var(--color-line);
  border-radius: 12px;
  background: var(--color-surface);
  list-style: none;
  overflow: hidden;
}

li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
}

li + li {
  border-top: 1px solid var(--color-line);
}

.text {
  display: grid;
  flex: 1 1 240px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.name {
  font-size: var(--text-large);
  font-weight: 700;
}

.detail {
  color: var(--color-text-muted);
}
</style>
