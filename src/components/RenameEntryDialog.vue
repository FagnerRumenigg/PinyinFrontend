<script setup lang="ts">
import { ref } from 'vue'

import { changeRegistryEntry } from '@/api/registryApi'
import { useRename } from '@/composables/useRename'
import type { RegistryKind } from '@/types/registry'

import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

/** The new name of an author or of a person. */
const props = defineProps<{ kind: RegistryKind; name: string }>()
const emit = defineEmits<{ close: []; saved: [name: string] }>()

const typed = ref(props.name)

const { isMergeAsked, isSaving, errorMessage, fieldErrors, confirm } = useRename(
  () => typed.value,
  (merge) =>
    changeRegistryEntry(props.kind, { name: props.name }, { name: typed.value.trim(), merge }),
)

async function save() {
  if (await confirm()) {
    emit('saved', typed.value.trim())
  }
}
</script>

<template>
  <ModalDialog
    :title="kind === 'authors' ? 'Editar autor' : 'Editar pessoa'"
    :subtitle="
      kind === 'authors'
        ? 'O nome muda em todos os livros.'
        : 'O nome muda em todos os empréstimos.'
    "
    @close="emit('close')"
  >
    <form class="dialog-form" novalidate @submit.prevent="save">
      <FormStatus :message="errorMessage" />
      <div class="field">
        <label for="entry-name">Nome</label>
        <input id="entry-name" v-model="typed" :aria-invalid="!!fieldErrors.name" />
        <p v-if="fieldErrors.name" class="error">{{ fieldErrors.name }}</p>
      </div>
      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button primary" :disabled="isSaving">
          {{ isMergeAsked ? 'Juntar os dois' : 'Salvar' }}
        </button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
form {
  margin-top: 20px;
}
</style>
