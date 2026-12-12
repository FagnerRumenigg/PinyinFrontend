<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'

import { getShelf, listShelves } from '@/api/shelvesApi'
import { copyCountLabel } from '@/composables/collectionLabels'
import { pendingCopy } from '@/composables/copyMoments'
import { focusedShelfId } from '@/composables/shelvesFocus'
import { useBookFace, type BookFace } from '@/composables/useBookFace'
import { useCopies } from '@/composables/useCopies'
import { useLoaded } from '@/composables/useLoaded'
import { useNotice } from '@/composables/useNotice'
import { useSlideDrag } from '@/composables/useSlideDrag'
import type { ShelfDetail } from '@/types/shelf'

import AppIcon, { type IconName } from './AppIcon.vue'
import BookShelf from './BookShelf.vue'
import LoadFailure from './LoadFailure.vue'
import OptionToggle from './OptionToggle.vue'
import ShelfDialog from './ShelfDialog.vue'
import ShelfFurniture from './ShelfFurniture.vue'

/** The library as furniture: one slide per shelf, then the books that are on none. */
const emit = defineEmits<{ libraryChanged: [] }>()
const { notify } = useNotice()
const {
  value: shelves,
  errorMessage,
  load,
} = useLoaded(async () => Promise.all((await listShelves()).map(({ id }) => getShelf(id))))
const loose = useCopies()
const face = useBookFace()
const FACES = [
  { value: 'cover', label: 'De frente', icon: 'book' },
  { value: 'spine', label: 'Lombada', icon: 'shelf' },
  { value: 'pile', label: 'Pilha', icon: 'layers' },
] satisfies { value: BookFace; label: string; icon: IconName }[]

const track = useTemplateRef('track')
const current = ref(0)
const isCreating = ref(false)
const { isDragging, begin } = useSlideDrag(track, goTo)

const slideCount = () => (shelves.value?.length ?? 0) + 1

/** Which slide is up; its shelf is the one to show when coming back to the library. */
function setCurrent(index: number) {
  current.value = index
  focusedShelfId.value = shelves.value?.[index]?.id ?? null
}

function goTo(index: number) {
  const element = track.value
  const target = Math.min(Math.max(index, 0), slideCount() - 1)
  setCurrent(target)
  element?.scrollTo?.({ left: target * element.clientWidth, behavior: 'smooth' })
}

function follow() {
  const element = track.value
  if (element?.clientWidth) {
    setCurrent(Math.round(element.scrollLeft / element.clientWidth))
  }
}

function slideKey(event: KeyboardEvent) {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    goTo(current.value + (event.key === 'ArrowLeft' ? -1 : 1))
  }
}

function replace(changed: ShelfDetail) {
  shelves.value = shelves.value?.map((shelf) => (shelf.id === changed.id ? changed : shelf)) ?? null
  focusedShelfId.value = changed.id
  reloadLoose()
}

function reloadLoose() {
  return loose.load('', { listing: { sort: 'TITLE', size: 24, unplaced: true } })
}

async function reloadAll() {
  emit('libraryChanged')
  await Promise.all([load(), reloadLoose()])
}

async function deleted(name: string) {
  notify(`A estante “${name}” foi excluída.`)
  await reloadAll()
  goTo(Math.min(current.value, slideCount() - 1))
}

async function created(shelf: ShelfDetail) {
  isCreating.value = false
  focusedShelfId.value = shelf.id
  await load()
  goTo(shelves.value?.findIndex(({ id }) => id === shelf.id) ?? 0)
}

function isShelved(copyId: number): boolean {
  return !!shelves.value?.some((shelf) =>
    shelf.rows.some((row) => row.copies.some((copy) => copy.id === copyId)),
  )
}

/** The books on no shelf come one page at a time: more are loaded until this one shows up. */
async function loadUpTo(copyId: number) {
  while (loose.hasMore.value && !loose.copies.value.some((copy) => copy.id === copyId)) {
    const loaded = loose.copies.value.length
    await loose.loadMore()
    if (loose.copies.value.length === loaded) {
      return
    }
  }
}

/** Shows a slide at once, without going through the others. */
function showSlide(index: number) {
  const element = track.value
  current.value = index
  element?.scrollTo?.({ left: index * element.clientWidth })
}

onMounted(async () => {
  // Asked before the books are on the screen, where each one uses its own moment up
  const newcomer = pendingCopy('arrived')
  await Promise.all([load(), reloadLoose()])
  if (newcomer !== null && shelves.value && !isShelved(newcomer)) {
    await loadUpTo(newcomer)
    showSlide(shelves.value.length)
    return
  }
  const index = shelves.value?.findIndex(({ id }) => id === focusedShelfId.value) ?? -1
  if (index > 0) {
    showSlide(index)
  }
})
</script>

<template>
  <div class="board">
    <LoadFailure v-if="errorMessage" :message="errorMessage" @retry="load" />
    <p v-else-if="!shelves" role="status">Carregando…</p>
    <template v-else>
      <div class="bar">
        <p v-if="!shelves.length">Você ainda não criou nenhuma estante.</p>
        <nav v-else class="dots" aria-label="Estantes">
          <button
            v-for="(shelf, index) in shelves"
            :key="shelf.id"
            type="button"
            class="dot"
            :aria-current="current === index"
            :aria-label="`Ir para a estante ${shelf.name}`"
            @click="goTo(index)"
          />
          <button
            type="button"
            class="dot"
            :aria-current="current === shelves.length"
            aria-label="Ir para os livros sem estante"
            @click="goTo(shelves.length)"
          />
        </nav>
        <OptionToggle v-model="face" label="Como os livros ficam" :options="FACES" class="faces" />
        <button type="button" class="button" @click="isCreating = true">
          <AppIcon name="plus" />
          Nova estante
        </button>
      </div>

      <div
        ref="track"
        class="track"
        :class="{ dragging: isDragging }"
        tabindex="0"
        aria-label="Estantes. Use as setas para passar de uma para outra."
        @scroll.passive="follow"
        @keydown="slideKey"
        @pointerdown="begin"
      >
        <div v-for="shelf in shelves" :key="shelf.id" class="slide">
          <ShelfFurniture
            :shelf="shelf"
            :face="face"
            @changed="replace"
            @reload="reloadAll"
            @deleted="deleted"
          />
        </div>
        <div class="slide">
          <section aria-label="Livros sem estante">
            <h2>Sem estante</h2>
            <p>{{ copyCountLabel(loose.total.value) }}</p>
            <RouterLink
              v-if="shelves.length && loose.total.value"
              :to="{ name: 'shelf-place' }"
              class="button primary place"
            >
              Colocar em uma estante
            </RouterLink>
            <BookShelf v-if="loose.copies.value.length" :copies="loose.copies.value" />
            <button
              v-if="loose.hasMore.value"
              type="button"
              class="button"
              @click="loose.loadMore()"
            >
              Carregar mais
            </button>
          </section>
        </div>
      </div>
      <p class="tip">
        Botão direito num livro mostra as opções. Arraste um livro para mudá-lo de lugar (ou use Alt
        + ← / →). Arraste fora das prateleiras para passar de uma estante para outra.
      </p>
    </template>

    <ShelfDialog v-if="isCreating" @close="isCreating = false" @saved="created" />
  </div>
</template>

<style scoped>
.bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
}

.faces {
  margin-left: auto;
}

.dots {
  display: flex;
  gap: 10px;
}

.dot {
  width: 14px;
  height: 14px;
  padding: 0;
  border: 2px solid var(--color-accent);
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
}

.dot[aria-current='true'] {
  background: var(--color-accent);
}

.track {
  display: flex;
  margin-top: 16px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}

.track.dragging {
  scroll-snap-type: none;
  cursor: grabbing;
  user-select: none;
}

.slide {
  flex: none;
  box-sizing: border-box;
  width: 100%;
  padding: 0 4px;
  scroll-snap-align: start;
}

.place {
  margin: 8px 0;
}

.tip {
  margin-top: 12px;
  font-style: italic;
  text-align: center;
}
</style>
