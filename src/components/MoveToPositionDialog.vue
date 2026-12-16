<script setup lang="ts">
import { ref } from 'vue'

import ModalDialog from './ModalDialog.vue'

/** Takes a book to any place of the order, also to one of another page. */
const props = defineProps<{ title: string; position: number; total: number }>()
const emit = defineEmits<{ close: []; move: [position: number] }>()

const chosen = ref(props.position)
</script>

<template>
  <ModalDialog
    title="Mover para a posição"
    :subtitle="`Onde fica “${title}”?`"
    @close="emit('close')"
  >
    <form class="dialog-form" @submit.prevent="emit('move', chosen)">
      <div class="field">
        <label for="position">Posição, de 1 a {{ total }}</label>
        <input id="position" v-model.number="chosen" type="number" min="1" :max="total" required />
      </div>
      <div class="dialog-actions">
        <button type="button" class="button" @click="emit('close')">Cancelar</button>
        <button type="submit" class="button primary">Mover</button>
      </div>
    </form>
  </ModalDialog>
</template>
