<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { getWish, updateWish } from '@/api/wishesApi'
import AppIcon from '@/components/AppIcon.vue'
import BackLink from '@/components/BackLink.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import WishForm from '@/components/WishForm.vue'
import { useNotice } from '@/composables/useNotice'
import { useSubmission } from '@/composables/useSubmission'
import { toWishDraft, toWishRequest, type WishDraft } from '@/composables/wishDraft'
import { useLoaded } from '@/composables/useLoaded'
import type { WishRequest } from '@/types/wish'

const id = Number(useRoute().params.id)
const router = useRouter()
const { notify } = useNotice()
const draft = ref<WishDraft | null>(null)
const { errorMessage: loadError, load } = useLoaded(async () => {
  const wish = await getWish(id)
  draft.value = toWishDraft(wish)
  return wish
})
const { isSaving, errorMessage, fieldErrors, submit } = useSubmission((request: WishRequest) =>
  updateWish(id, request),
)

async function save() {
  if (draft.value && (await submit(toWishRequest(draft.value)))) {
    notify('Desejo atualizado.')
    await router.push({ name: 'wishes' })
  }
}

load()
</script>

<template>
  <BackLink :to="{ name: 'wishes' }" label="Voltar ao Quero comprar" />
  <h1 class="with-icon"><AppIcon name="cart" /> Editar desejo</h1>
  <p class="subtitle">Apenas o título é obrigatório.</p>

  <LoadFailure v-if="loadError" :message="loadError" @retry="load" />
  <p v-else-if="!draft" role="status">Carregando…</p>
  <WishForm
    v-else
    v-model="draft"
    :errors="fieldErrors"
    :error-message="errorMessage"
    :is-saving="isSaving"
    save-label="Salvar alterações"
    @save="save"
  />
</template>
