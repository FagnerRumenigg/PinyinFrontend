<script setup lang="ts">
import { ref } from 'vue'

import { renameShelfRow } from '@/api/shelvesApi'
import { rowLabel } from '@/composables/shelfLabels'
import { useSubmission } from '@/composables/useSubmission'
import type { ShelfDetail, ShelfRow } from '@/types/shelf'

import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

const props = defineProps<{ shelfId: number; row: ShelfRow }>()
const emit = defineEmits<{ close: []; saved: [shelf: ShelfDetail] }>()

const name = ref(props.row.name ?? '')
const numbered = rowLabel({ position: props.row.position, name: null })

const { isSaving, errorMessage, fieldErrors, submit } = useSubmission((typed: string) =>
  renameShelfRow(props.shelfId, props.row.id, typed),
)

async function save() {
  const saved = await submit(name.value.trim())
  if (saved) {
    emit('saved', saved)
  }
}
</script>

<template>
  <ModalDialog
    title="Nomear prateleira"
    :subtitle="`Em branco, ela volta a ser “${numbered}”.`"
    @close="emit('close')"
  >
    <form class="dialog-form" novalidate @submit.prevent="save">
      <FormStatus :message="errorMessage" />

      <div class="field">
        <label for="row-name">Nome da prateleira</label>
        <input
          id="row-name"
          v-model="name"
          type="text"
          maxlength="60"
          placeholder="Ex.: Mangás, Favoritos, Para ler"
          autocomplete="off"
          autofocus
          :aria-invalid="!!fieldErrors.name"
        />
        <p v-if="fieldErrors.name" class="error">{{ fieldErrors.name }}</p>
      </div>

      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button primary" :disabled="isSaving">Salvar nome</button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
form {
  margin-top: 20px;
}
</style>
