<script setup lang="ts">
import { ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'

import { listCollections } from '@/api/collectionsApi'
import AppIcon from '@/components/AppIcon.vue'
import BlankState from '@/components/BlankState.vue'
import ButtonContent from '@/components/ButtonContent.vue'
import CollectionCard from '@/components/CollectionCard.vue'
import CollectionDialog from '@/components/CollectionDialog.vue'
import DeleteCollectionDialog from '@/components/DeleteCollectionDialog.vue'
import ListPagination from '@/components/ListPagination.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import { useNotice } from '@/composables/useNotice'
import { useNumberedPages } from '@/composables/useNumberedPages'
import { useTypedTerm } from '@/composables/useTypedTerm'
import type { Collection, CollectionSort } from '@/types/collection'

const SORT_OPTIONS: { value: CollectionSort; label: string }[] = [
  { value: 'NAME', label: 'Nome: A–Z' },
  { value: 'NAME_DESC', label: 'Nome: Z–A' },
  { value: 'NEWEST', label: 'Criadas recentemente' },
]

const PAGE_SIZE = 24

const router = useRouter()
const { notify } = useNotice()
const sort = ref<CollectionSort>('NAME')
const searched = ref('')
const { term, searchAfterPause } = useTypedTerm((typed) => {
  searched.value = typed.trim()
  show(1)
})
const {
  items: collections,
  total,
  totalPages,
  isLoading,
  errorMessage,
  page,
  show,
} = useNumberedPages((index) =>
  listCollections({ query: searched.value, sort: sort.value, page: index, size: PAGE_SIZE }),
)

const isCreating = ref(false)
const edited = shallowRef<Collection | null>(null)
const deleted = shallowRef<Collection | null>(null)

function openCreated(collection: Collection) {
  isCreating.value = false
  router.push({ name: 'collection', params: { id: collection.id } })
}

async function finishEdit() {
  edited.value = null
  await show(page.value)
}

async function finishDelete() {
  const name = deleted.value?.name
  deleted.value = null
  notify(`A coleção “${name}” foi excluída.`)
  await show(page.value)
  // The deleted one may have been the last of its page
  if (!collections.value.length && page.value > 1) {
    await show(page.value - 1)
  }
}

show(1)
</script>

<template>
  <section>
    <div class="heading">
      <div>
        <h1 class="with-icon"><AppIcon name="layers" /> Coleções</h1>
        <p class="subtitle">Seus exemplares, organizados do seu jeito.</p>
      </div>
      <button type="button" class="button" @click="isCreating = true">
        <ButtonContent icon="newCollection" label="Criar coleção" />
      </button>
    </div>

    <div class="filters">
      <div class="field">
        <label for="collection-search" class="visually-hidden">Pesquisar coleções</label>
        <input
          id="collection-search"
          v-model="term"
          type="search"
          placeholder="Pesquisar coleções"
          @input="searchAfterPause"
        />
      </div>
      <div class="field">
        <label for="collection-order" class="visually-hidden">Ordenar por</label>
        <select id="collection-order" v-model="sort" @change="show(1)">
          <option v-for="option in SORT_OPTIONS" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
      </div>
    </div>

    <LoadFailure v-if="errorMessage" :message="errorMessage" @retry="show(page)" />
    <p v-else-if="isLoading && !collections.length" role="status">Carregando…</p>
    <BlankState v-else-if="!collections.length" role="status">
      <p>
        {{
          searched
            ? `Nenhuma coleção encontrada para “${searched}”.`
            : 'Você ainda não criou nenhuma coleção.'
        }}
      </p>
    </BlankState>
    <ul v-else class="collections">
      <CollectionCard
        v-for="collection in collections"
        :key="collection.id"
        :collection="collection"
        @edit="edited = collection"
        @delete="deleted = collection"
      />
    </ul>

    <ListPagination
      v-if="totalPages > 1"
      :page="page"
      :total-pages="totalPages"
      :page-size="PAGE_SIZE"
      :total="total"
      noun="coleções"
      @go="show"
    />

    <p class="footnote">Um exemplar pode participar de várias coleções.</p>

    <CollectionDialog v-if="isCreating" @close="isCreating = false" @saved="openCreated" />
    <CollectionDialog
      v-if="edited"
      :collection="edited"
      @close="edited = null"
      @saved="finishEdit"
    />
    <DeleteCollectionDialog
      v-if="deleted"
      :collection="deleted"
      @close="deleted = null"
      @deleted="finishDelete"
    />
  </section>
</template>

<style scoped>
.heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.filters {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: 18px;
  margin: 20px 0 16px;
}

.collections {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(380px, 100%), 1fr));
  gap: 16px;
  list-style: none;
}
</style>
