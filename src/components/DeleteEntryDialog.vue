<script setup lang="ts">
import { computed } from 'vue'

import { deleteRegistryEntry } from '@/api/registryApi'
import { deletionWarning, entryLabel, isDeletionBlocked } from '@/composables/registryTabs'
import { useSubmission } from '@/composables/useSubmission'
import type { RegistryEntry, RegistryKind } from '@/types/registry'

import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

const props = defineProps<{ kind: RegistryKind; entry: RegistryEntry }>()
const emit = defineEmits<{ close: []; deleted: [] }>()

const isBlocked = computed(() => isDeletionBlocked(props.entry))

const { isSaving, errorMessage, submit } = useSubmission(async (entry: RegistryEntry) => {
  await deleteRegistryEntry(props.kind, entry)
  return true
})

async function confirm() {
  if (await submit(props.entry)) {
    emit('deleted')
  }
}
</script>

<template>
  <ModalDialog title="Excluir" :subtitle="`Excluir “${entryLabel(entry)}”?`" @close="emit('close')">
    <form class="dialog-form" @submit.prevent="confirm">
      <FormStatus :message="errorMessage" />
      <p v-if="isBlocked">
        {{ entry.name }} está com um empréstimo em aberto. Registre a devolução antes de excluir.
      </p>
      <p v-else>{{ deletionWarning(kind, entry) }}</p>
      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button v-if="!isBlocked" type="submit" class="button danger" :disabled="isSaving">
          Excluir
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
