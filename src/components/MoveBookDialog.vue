<script setup lang="ts">
import { placeInShelf } from '@/api/shelvesApi'
import { useShelfDestination } from '@/composables/useShelfDestination'
import { useSubmission } from '@/composables/useSubmission'
import type { CopySummary } from '@/types/copy'
import type { ShelfDetail } from '@/types/shelf'

import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'
import ShelfDestinationFields from './ShelfDestinationFields.vue'

/** Takes one book to the end of a level, of this shelf or of another. */
const props = defineProps<{ copy: CopySummary; shelfId: number }>()
const emit = defineEmits<{ close: []; moved: [shelf: ShelfDetail] }>()

const { shelves, shelf, shelfId, rowId, loadError, start } = useShelfDestination(
  props.shelfId,
  null,
)

const { isSaving, errorMessage, submit } = useSubmission((copyIds: number[]) =>
  placeInShelf(shelfId.value!, rowId.value!, copyIds),
)

async function move() {
  const moved = await submit([props.copy.id])
  if (moved) {
    emit('moved', moved)
  }
}

start()
</script>

<template>
  <ModalDialog
    title="Mover livro"
    :subtitle="`Para onde vai “${copy.title}”?`"
    @close="emit('close')"
  >
    <form class="dialog-form" @submit.prevent="move">
      <FormStatus :message="errorMessage ?? loadError" />
      <ShelfDestinationFields
        v-model:shelf-id="shelfId"
        v-model:row-id="rowId"
        :shelves="shelves ?? []"
        :rows="shelf?.rows ?? []"
      />
      <p>O livro entra no fim da prateleira.</p>
      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button primary" :disabled="isSaving || !rowId">Mover</button>
      </div>
    </form>
  </ModalDialog>
</template>
