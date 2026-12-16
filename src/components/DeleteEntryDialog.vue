<script setup lang="ts">
import { computed } from 'vue'

import { deleteRegistryEntry } from '@/api/registryApi'
import { deletionWarning, isDeletionBlocked } from '@/composables/registryTabs'
import { useSubmission } from '@/composables/useSubmission'
import type { RegistryEntry, RegistryKind } from '@/types/registry'

import FormStatus from './FormStatus.vue'
import ModalDialog from './ModalDialog.vue'

const props = defineProps<{ kind: RegistryKind; entry: RegistryEntry }>()
const emit = defineEmits<{ close: []; deleted: [] }>()

const isBlocked = computed(() => isDeletionBlocked(props.entry))

const { isSaving, errorMessage, submit } = useSubmission(async (name: string) => {
  await deleteRegistryEntry(props.kind, name)
  return true
})

async function confirm() {
  if (await submit(props.entry.name)) {
    emit('deleted')
  }
}
</script>

<template>
  <ModalDialog title="Excluir" :subtitle="`Excluir “${entry.name}”?`" @close="emit('close')">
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
