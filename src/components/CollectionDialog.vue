<script setup lang="ts">
import { reactive } from 'vue'

import { createCollection, updateCollection } from '@/api/collectionsApi'
import { useSubmission } from '@/composables/useSubmission'
import type { Collection, CollectionRequest } from '@/types/collection'

import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

/** Creates a collection, or changes the one given. */
const props = defineProps<{ collection?: Collection }>()
const emit = defineEmits<{ close: []; saved: [collection: Collection] }>()

const form = reactive({
  name: props.collection?.name ?? '',
  description: props.collection?.description ?? '',
})

const { isSaving, errorMessage, fieldErrors, submit } = useSubmission(
  (request: CollectionRequest) =>
    props.collection ? updateCollection(props.collection.id, request) : createCollection(request),
)

async function save() {
  const saved = await submit({
    name: form.name.trim(),
    description: form.description.trim() || null,
  })
  if (saved) {
    emit('saved', saved)
  }
}
</script>

<template>
  <ModalDialog
    :title="collection ? 'Editar coleção' : 'Criar coleção'"
    :subtitle="collection ? 'Altere o nome ou a descrição.' : 'Dê um nome ao seu novo agrupamento.'"
    @close="emit('close')"
  >
    <form class="dialog-form" novalidate @submit.prevent="save">
      <FormStatus :message="errorMessage" />

      <div class="field">
        <label for="collection-name">Nome da coleção *</label>
        <input
          id="collection-name"
          v-model="form.name"
          type="text"
          placeholder="Ex.: Favoritos, Terror, HQs do Ram V"
          autocomplete="off"
          required
          autofocus
          :aria-invalid="!!fieldErrors.name"
          aria-describedby="collection-name-help"
        />
        <p v-if="fieldErrors.name" id="collection-name-help" class="error">
          {{ fieldErrors.name }}
        </p>
        <p v-else id="collection-name-help" class="hint">Este é o único campo obrigatório.</p>
      </div>

      <div class="field">
        <label for="collection-description">Descrição (opcional)</label>
        <textarea
          id="collection-description"
          v-model="form.description"
          rows="3"
          placeholder="O que reúne os exemplares desta coleção?"
          :aria-invalid="!!fieldErrors.description"
        />
        <p v-if="fieldErrors.description" class="error">{{ fieldErrors.description }}</p>
      </div>

      <p v-if="!collection" class="note">
        Você pode adicionar exemplares depois. A coleção também pode ficar vazia.
      </p>

      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button primary" :disabled="isSaving">
          {{ collection ? 'Salvar alterações' : 'Criar coleção' }}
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
