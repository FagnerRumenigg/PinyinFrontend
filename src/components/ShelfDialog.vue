<script setup lang="ts">
import { ref } from 'vue'

import { createShelf, updateShelf } from '@/api/shelvesApi'
import { useSubmission } from '@/composables/useSubmission'
import type { ShelfDetail, ShelfRequest } from '@/types/shelf'

import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

/** Creates a shelf, or renames the one given. */
const props = defineProps<{ shelf?: { id: number; name: string } }>()
const emit = defineEmits<{ close: []; saved: [shelf: ShelfDetail] }>()

const name = ref(props.shelf?.name ?? '')

const { isSaving, errorMessage, fieldErrors, submit } = useSubmission((request: ShelfRequest) =>
  props.shelf ? updateShelf(props.shelf.id, request) : createShelf(request),
)

async function save() {
  const saved = await submit({ name: name.value.trim() })
  if (saved) {
    emit('saved', saved)
  }
}
</script>

<template>
  <ModalDialog
    :title="shelf ? 'Renomear estante' : 'Criar estante'"
    :subtitle="shelf ? 'Escolha outro nome.' : 'Um móvel com prateleiras para os seus livros.'"
    @close="emit('close')"
  >
    <form class="dialog-form" novalidate @submit.prevent="save">
      <FormStatus :message="errorMessage" />

      <div class="field">
        <label for="shelf-name">Nome da estante *</label>
        <input
          id="shelf-name"
          v-model="name"
          type="text"
          placeholder="Ex.: Sala, Quarto, Mangás"
          autocomplete="off"
          required
          autofocus
          :aria-invalid="!!fieldErrors.name"
        />
        <p v-if="fieldErrors.name" class="error">{{ fieldErrors.name }}</p>
      </div>

      <p v-if="!shelf" class="note">
        A estante nasce com uma prateleira. Você acrescenta as outras quando precisar.
      </p>

      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button primary" :disabled="isSaving">
          {{ shelf ? 'Salvar nome' : 'Criar estante' }}
        </button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
form {
  margin-top: 20px;
}

.note {
  padding: 12px 16px;
  border: 1px solid var(--color-accent);
  border-radius: 8px;
}
</style>
