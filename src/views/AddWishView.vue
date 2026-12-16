<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { createWish } from '@/api/wishesApi'
import AppIcon from '@/components/AppIcon.vue'
import BackLink from '@/components/BackLink.vue'
import WishForm from '@/components/WishForm.vue'
import { useNotice } from '@/composables/useNotice'
import { useSubmission } from '@/composables/useSubmission'
import { emptyWishDraft, toWishRequest } from '@/composables/wishDraft'

const router = useRouter()
const { notify } = useNotice()
const draft = ref(emptyWishDraft())
const { isSaving, errorMessage, fieldErrors, submit } = useSubmission(createWish)

async function save() {
  const saved = await submit(toWishRequest(draft.value))
  if (saved) {
    notify(`“${saved.title}” foi guardado nos desejos.`)
    await router.push({ name: 'wishes' })
  }
}
</script>

<template>
  <BackLink :to="{ name: 'wishes' }" label="Voltar ao Quero comprar" />
  <h1 class="with-icon"><AppIcon name="cart" /> Adicionar desejo</h1>
  <p class="subtitle">Guarde uma ideia agora. Escolha a edição quando quiser.</p>

  <WishForm
    v-model="draft"
    :errors="fieldErrors"
    :error-message="errorMessage"
    :is-saving="isSaving"
    save-label="Salvar desejo"
    @save="save"
  />
</template>
