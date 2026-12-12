<script setup lang="ts">
import { nextTick, shallowRef } from 'vue'
import { useRouter } from 'vue-router'

import { ApiError } from '@/api/ApiError'
import { getCopy } from '@/api/copiesApi'
import { useNotice } from '@/composables/useNotice'
import type { Copy, CopySummary } from '@/types/copy'

import ContextMenu from './ContextMenu.vue'
import MoveBookDialog from './MoveBookDialog.vue'
import RemoveCopyDialog from './RemoveCopyDialog.vue'
import ReturnCopyDialog from './ReturnCopyDialog.vue'

/** What can be done with a book of the furniture, from the menu of the right button. */
defineProps<{ shelfId: number }>()
const emit = defineEmits<{
  takeOut: [copy: CopySummary]
  changed: []
  /** The book is no longer in the library, though it is still on the screen */
  removed: [copy: CopySummary]
  /** A pile begins, or stops beginning, at the book */
  pile: [copy: CopySummary, startsPile: boolean]
}>()

const router = useRouter()
const { notify } = useNotice()

const menu = shallowRef<{
  copy: CopySummary
  x: number
  y: number
  pile?: 'split' | 'join'
} | null>(null)
const moving = shallowRef<CopySummary | null>(null)
const returning = shallowRef<Copy | null>(null)
const removing = shallowRef<Copy | null>(null)
let opener: HTMLElement | null = null

/** pile is what can be done about piles with this book, when they are on screen. */
function open(copy: CopySummary, x: number, y: number, pile?: 'split' | 'join') {
  opener = document.activeElement as HTMLElement | null
  menu.value = { copy, x, y, pile }
}

/** Closes the menu, giving the focus back to the book, and tells which book it was. */
async function choose(): Promise<CopySummary> {
  const { copy } = menu.value!
  close()
  await nextTick()
  return copy
}

function close() {
  menu.value = null
  opener?.focus()
}

async function go(name: 'copy' | 'edit-copy' | 'lend-copy') {
  const { id } = await choose()
  await router.push({ name, params: { id } })
}

/** The dialogs of returning and of removing need the whole record of the copy. */
async function load(copy: CopySummary): Promise<Copy | null> {
  try {
    return await getCopy(copy.id)
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error
    }
    notify(error.message)
    return null
  }
}

async function startMove() {
  moving.value = await choose()
}

async function startReturn() {
  returning.value = await load(await choose())
}

async function startRemove() {
  removing.value = await load(await choose())
}

async function setPileStart(startsPile: boolean) {
  emit('pile', await choose(), startsPile)
}

async function finishRemoval() {
  const copy = removing.value!
  removing.value = null
  notify(`“${copy.title}” foi removido do acervo.`)
  // The dialog is gone before the book starts to leave
  await nextTick()
  emit('removed', copy)
}

async function takeOut() {
  emit('takeOut', await choose())
}

function finish(message: string) {
  moving.value = returning.value = removing.value = null
  notify(message)
  emit('changed')
}

defineExpose({ open })
</script>

<template>
  <ContextMenu
    v-if="menu"
    :label="`Opções de ${menu.copy.title}`"
    :x="menu.x"
    :y="menu.y"
    @close="close"
  >
    <button type="button" role="menuitem" @click="go('copy')">Abrir detalhes</button>
    <button v-if="menu.copy.lent" type="button" role="menuitem" @click="startReturn">
      Registrar devolução
    </button>
    <button v-else type="button" role="menuitem" @click="go('lend-copy')">Emprestar</button>
    <button type="button" role="menuitem" @click="go('edit-copy')">Editar</button>
    <button type="button" role="menuitem" @click="startMove">Mover para…</button>
    <button v-if="menu.pile === 'split'" type="button" role="menuitem" @click="setPileStart(true)">
      Começar uma pilha aqui
    </button>
    <button v-if="menu.pile === 'join'" type="button" role="menuitem" @click="setPileStart(false)">
      Juntar com a pilha da esquerda
    </button>
    <button type="button" role="menuitem" @click="takeOut">Tirar da estante</button>
    <button type="button" role="menuitem" class="danger" @click="startRemove">
      Remover do acervo
    </button>
  </ContextMenu>

  <MoveBookDialog
    v-if="moving"
    :copy="moving"
    :shelf-id="shelfId"
    @close="moving = null"
    @moved="finish(`“${moving.title}” mudou de lugar.`)"
  />
  <ReturnCopyDialog
    v-if="returning?.loan"
    :copy="returning"
    :loan="returning.loan"
    @close="returning = null"
    @returned="finish(`Devolução de “${returning.title}” registrada.`)"
  />
  <RemoveCopyDialog
    v-if="removing"
    :copy="removing"
    @close="removing = null"
    @removed="finishRemoval"
  />
</template>
