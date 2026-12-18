<script setup lang="ts">
import { nextTick, onMounted, ref, useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'

import { ApiError } from '@/api/ApiError'
import { listCopies, listSelectionIds } from '@/api/copiesApi'
import { copyCountLabel } from '@/composables/collectionLabels'
import { pendingCopy } from '@/composables/copyMoments'
import { holdScreen } from '@/composables/motion'
import { focusedShelfId } from '@/composables/shelvesFocus'
import type { BookFace } from '@/composables/useBookFace'
import { useNotice } from '@/composables/useNotice'
import { useNumberedPages } from '@/composables/useNumberedPages'
import { useShelfSlides } from '@/composables/useShelfSlides'
import { useSlideDrag } from '@/composables/useSlideDrag'
import type { ShelfDetail } from '@/types/shelf'

import ButtonContent from './ButtonContent.vue'
import BookShelf from './BookShelf.vue'
import ListPagination from './ListPagination.vue'
import LoadFailure from './LoadFailure.vue'
import ShelfDialog from './ShelfDialog.vue'
import ShelfFurniture from './ShelfFurniture.vue'
import SlideArrow from './SlideArrow.vue'

const LOOSE_PAGE_SIZE = 24

/** The library as furniture: one slide per shelf, then the books that are on none. */
defineProps<{ face: BookFace }>()
const emit = defineEmits<{ libraryChanged: [] }>()
const { notify } = useNotice()
const { shelves, opened, errorMessage, start, open, find, reload, replace } = useShelfSlides()
const {
  items: looseCopies,
  total: looseTotal,
  totalPages: loosePages,
  page: loosePage,
  show: showLoosePage,
} = useNumberedPages((index) =>
  listCopies(index, '', { sort: 'TITLE', size: LOOSE_PAGE_SIZE, unplaced: true }),
)
const track = useTemplateRef('track')
const current = ref(0)
const isCreating = ref(false)
const { isDragging, begin } = useSlideDrag(track, goTo)

const shelfCount = () => shelves.value?.length ?? 0
const slideCount = () => shelfCount() + 1
const detailOf = (id: number | undefined) => (id === undefined ? undefined : opened.value.get(id))

/** Which slide is up; its shelf is the one to show when coming back to the library. */
async function setCurrent(index: number) {
  current.value = index
  focusedShelfId.value = shelves.value?.[index]?.id ?? null
  await open(index)
  if (current.value === index) {
    focusedShelfId.value = shelves.value?.[index]?.id ?? null
  }
}

function goTo(index: number) {
  const element = track.value
  const target = Math.min(Math.max(index, 0), slideCount() - 1)
  void setCurrent(target)
  element?.scrollTo?.({ left: target * element.clientWidth, behavior: 'smooth' })
}

function follow() {
  const element = track.value
  if (!element?.clientWidth) {
    return
  }
  const position = element.scrollLeft / element.clientWidth
  void setCurrent(Math.round(position))
  // Between two slides, both are on the screen
  void open(Math.floor(position))
  void open(Math.ceil(position))
}

function slideKey(event: KeyboardEvent) {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    goTo(current.value + (event.key === 'ArrowLeft' ? -1 : 1))
  }
}

async function reloadLoose() {
  await showLoosePage(loosePage.value)
  // The last books of a page may have left it
  if (!looseCopies.value.length && loosePage.value > 1) {
    await showLoosePage(Math.max(loosePages.value, 1))
  }
}

function change(changed: ShelfDetail) {
  replace(changed)
  focusedShelfId.value = changed.id
  void reloadLoose()
}

async function reloadAll() {
  emit('libraryChanged')
  await Promise.all([reload(current.value), reloadLoose()])
}

async function deleted(name: string) {
  notify(`A estante “${name}” foi excluída.`)
  await reloadAll()
  await nextTick()
  goTo(Math.min(current.value, slideCount() - 1))
}

async function created(shelf: ShelfDetail) {
  isCreating.value = false
  focusedShelfId.value = shelf.id
  await start()
  const index = await find(shelf.id)
  await nextTick()
  goTo(Math.max(index, 0))
}

/** Shows a slide at once, without going through the others. */
async function showSlide(index: number) {
  current.value = index
  await open(index)
  await nextTick()
  const element = track.value
  element?.scrollTo?.({ left: index * element.clientWidth })
}

async function isLoose(copyId: number): Promise<boolean> {
  try {
    return (await listSelectionIds('', { unplaced: true }, null)).includes(copyId)
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error
    }
    return false
  }
}

/** The books on no shelf come one page at a time: the pages are turned until this one shows up. */
async function turnUpTo(copyId: number) {
  const isShown = () => looseCopies.value.some((copy) => copy.id === copyId)
  for (let number = 2; !isShown() && number <= loosePages.value; number += 1) {
    await showLoosePage(number)
  }
}

async function openBoard() {
  // Asked before the books are on the screen, where each one uses its own moment up
  const newcomer = pendingCopy('arrived')
  await Promise.all([start(), showLoosePage(1)])
  if (newcomer !== null && shelfCount() && (await isLoose(newcomer))) {
    await turnUpTo(newcomer)
    await showSlide(shelfCount())
    return
  }
  const focused = focusedShelfId.value
  const index = focused === null ? -1 : await find(focused)
  await showSlide(Math.max(index, 0))
}

onMounted(() => holdScreen(openBoard()))
</script>

<template>
  <div class="board">
    <LoadFailure v-if="errorMessage" :message="errorMessage" @retry="reload(current)" />
    <p v-else-if="!shelves" role="status">Carregando…</p>
    <template v-else>
      <div class="bar">
        <p v-if="!shelves.length">Você ainda não criou nenhuma estante.</p>
        <nav v-else class="room-tabs" aria-label="Estantes">
          <button
            v-for="(shelf, index) in shelves"
            :key="index"
            type="button"
            class="room-tab"
            :aria-current="current === index"
            :aria-label="`Ir para a estante ${shelf?.name ?? index + 1}`"
            @click="goTo(index)"
          >
            {{ shelf?.name ?? index + 1 }}
          </button>
          <button
            type="button"
            class="room-tab"
            :aria-current="current === shelves.length"
            aria-label="Ir para os livros sem estante"
            @click="goTo(shelves.length)"
          >
            Sem estante
          </button>
        </nav>
        <button type="button" class="button" @click="isCreating = true">
          <ButtonContent icon="newBookcase" label="Nova estante" />
        </button>
      </div>

      <div class="carousel" :class="{ flanked: shelves.length }">
        <SlideArrow
          v-if="shelves.length"
          to="previous"
          label="Estante anterior"
          :is-at-end="current === 0"
          @click="goTo(current - 1)"
        />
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
          <div v-for="(shelf, index) in shelves" :key="shelf?.id ?? `place-${index}`" class="slide">
            <ShelfFurniture
              v-if="detailOf(shelf?.id)"
              :shelf="detailOf(shelf?.id)!"
              :face="face"
              @changed="change"
              @reload="reloadAll"
              @deleted="deleted"
            />
            <p v-else role="status">Carregando…</p>
          </div>
          <div class="slide">
            <section aria-label="Livros sem estante">
              <h2>Sem estante</h2>
              <p>{{ copyCountLabel(looseTotal) }}</p>
              <RouterLink
                v-if="shelves.length && looseTotal"
                :to="{ name: 'shelf-place' }"
                class="button primary place"
              >
                Colocar em uma estante
              </RouterLink>
              <BookShelf v-if="looseCopies.length" :copies="looseCopies" />
              <ListPagination
                v-if="loosePages > 1"
                :page="loosePage"
                :total-pages="loosePages"
                :page-size="LOOSE_PAGE_SIZE"
                :total="looseTotal"
                @go="showLoosePage"
              />
            </section>
          </div>
        </div>
        <SlideArrow
          v-if="shelves.length"
          to="next"
          label="Próxima estante"
          :is-at-end="current === shelves.length"
          @click="goTo(current + 1)"
        />
      </div>
      <p class="tip">
        Botão direito num livro mostra as opções. Arraste um livro para mudá-lo de lugar (ou use Alt
        + ← / →). Use as abas ou as setas dos lados para passar de uma estante para outra.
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
  align-items: flex-end;
  gap: 12px;
  margin-top: 16px;
}

/* The tabs are the bookcases, side by side; the chosen one is joined to the bar below */
.room-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 5px;
  margin-bottom: -1px;
}

.room-tab {
  min-height: 43px;
  padding: 10px 22px;
  border: 1px solid var(--color-line);
  border-bottom: 0;
  border-radius: var(--radius-control) var(--radius-control) 0 0;
  background: color-mix(in srgb, var(--color-text) 8%, var(--color-surface));
  color: var(--color-text);
  font-weight: 600;
  cursor: pointer;
}

.room-tab:hover {
  background: color-mix(in srgb, var(--color-text) 14%, var(--color-surface));
}

.room-tab[aria-current='true'] {
  min-height: 49px;
  border-color: var(--color-frame);
  background: var(--color-frame);
  color: var(--color-frame-text);
  font-weight: 700;
}

.carousel {
  display: flex;
  gap: 4px;
  /* Takes back the room each slide leaves for the shadow, so the bookcase lines up with the tabs */
  margin-inline: -8px;
}

/* The arrows stand in the margin of the page, so that the bookcase keeps its width */
.carousel.flanked {
  margin-inline: -48px;
}

.track {
  display: flex;
  flex: 1;
  min-width: 0;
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
  /* Room for the shadow of the furniture, that the track would cut */
  padding: 0 8px 30px;
  scroll-snap-align: start;
}

.place {
  margin: 8px 0;
}

.tip {
  color: var(--color-text-muted);
  font-size: var(--text-small);
  text-align: center;
}
</style>
