<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import BackLink from '@/components/BackLink.vue'
import ButtonContent from '@/components/ButtonContent.vue'
import CopyCover from '@/components/CopyCover.vue'
import EditionTag from '@/components/EditionTag.vue'
import ErrorNotice from '@/components/ErrorNotice.vue'
import LoadFailure from '@/components/LoadFailure.vue'
import RemoveCopyDialog from '@/components/RemoveCopyDialog.vue'
import ReturnCopyDialog from '@/components/ReturnCopyDialog.vue'
import { isAnimated } from '@/composables/animations'
import { sendAway } from '@/composables/bookExit'
import { takeMoment } from '@/composables/copyMoments'
import { editionDetails, formatDate, purchaseDetails, volumeLabel } from '@/composables/copyDetails'
import { bookTransitionName } from '@/composables/featuredBook'
import { STATUS_LABELS } from '@/composables/loanLabels'
import { REASON_LABELS } from '@/composables/removalLabels'
import { useCopy } from '@/composables/useCopy'
import { useEscapeKey } from '@/composables/useEscapeKey'
import { useNotice } from '@/composables/useNotice'
import { useRestore } from '@/composables/useRestore'
import { previousAddress } from '@/router/previous'
import { libraryLocation } from '@/router/search'

const route = useRoute()
const router = useRouter()
const id = Number(route.params.id)
const { copy, errorMessage, load } = useCopy(id)

// Going back keeps the search or the filters that were open
const history = previousAddress(router, 'history')
const loans = previousAddress(router, 'loans')
const collection = previousAddress(router, 'collection')
const origin =
  history ?? loans ?? collection ?? previousAddress(router, 'library') ?? libraryLocation()
const originName = history
  ? 'ao histórico'
  : loans
    ? 'aos emprestados'
    : collection
      ? 'à coleção'
      : 'à biblioteca'

const { notify } = useNotice()
const { isRestoring, restoreError, restore } = useRestore()
const isRemoving = ref(false)
const coverFrame = useTemplateRef('coverFrame')
// The page with the details turns from the fold of the book
const opensAsBook = isAnimated('opening')
const animatesLending = isAnimated('lending')
const isJustLent = takeMoment(id, 'lent') && animatesLending

async function leaveAfterRemoval() {
  const title = copy.value?.title
  isRemoving.value = false
  // The dialog is gone before the book starts to leave
  await nextTick()
  await sendAway(coverFrame.value, 'removal')
  await router.push(libraryLocation())
  notify(`“${title}” foi removido do acervo.`)
}

async function bringBack() {
  if (copy.value && (await restore(id, copy.value.title))) {
    await load()
  }
}

const isReturning = ref(false)

async function finishReturn() {
  isReturning.value = false
  notify(`Devolução de “${copy.value?.title}” registrada.`)
  await load()
}

const situation = computed(() => {
  if (copy.value?.removal) return { icon: 'history', label: 'Fora do acervo' } as const
  if (copy.value?.loan) return { icon: 'people', label: 'Emprestado' } as const
  return { icon: 'book', label: 'No acervo' } as const
})

const edition = computed(() => (copy.value ? editionDetails(copy.value) : []))
const purchase = computed(() => (copy.value ? purchaseDetails(copy.value) : []))
const series = computed(() =>
  [copy.value?.series, volumeLabel(copy.value?.volume ?? null)].filter(Boolean).join(' · '),
)

useEscapeKey(() => router.push(origin))
load()
</script>

<template>
  <BackLink :to="origin" :label="`Voltar ${originName}`" />
  <h1>Detalhes do exemplar</h1>

  <LoadFailure v-if="errorMessage" :message="errorMessage" @retry="load" />
  <p v-else-if="!copy" role="status">Carregando…</p>
  <div v-else class="open-book">
    <div class="page cover-page">
      <div
        ref="coverFrame"
        class="cover-frame"
        :class="{ struck: isJustLent }"
        :style="{ viewTransitionName: bookTransitionName(id) }"
      >
        <CopyCover
          :copy="copy"
          :author="copy.authors.join(', ')"
          :publisher="copy.publisher ?? undefined"
          :volume="copy.volume"
        />
        <!-- Seen by the eyes only: the situation below says the same -->
        <Transition name="rubber" :appear="isJustLent" :css="animatesLending">
          <p v-if="copy.loan && !copy.removal" class="rubber-stamp" aria-hidden="true">
            Emprestado
          </p>
        </Transition>
      </div>
      <h2 class="title">{{ copy.title }}</h2>
      <EditionTag :name="copy.editionName" />
      <p v-if="copy.authors.length" class="subtitle">{{ copy.authors.join(' · ') }}</p>
      <Transition name="stamp" mode="out-in" :appear="isJustLent" :css="animatesLending">
        <p :key="situation.label" class="badge">
          <AppIcon :name="situation.icon" />
          {{ situation.label }}
        </p>
      </Transition>
    </div>

    <div class="page" :style="{ viewTransitionName: opensAsBook ? 'pages' : undefined }">
      <ErrorNotice v-if="restoreError">
        <p>{{ restoreError }}</p>
      </ErrorNotice>

      <section v-if="copy.removal">
        <h3>Saída do acervo</h3>
        <dl>
          <dt>Data</dt>
          <dd>{{ formatDate(copy.removal.removedOn) }}</dd>
          <dt>Motivo</dt>
          <dd>{{ copy.removal.reason ? REASON_LABELS[copy.removal.reason] : 'Não informado' }}</dd>
          <template v-if="copy.removal.note">
            <dt>Observação</dt>
            <dd>{{ copy.removal.note }}</dd>
          </template>
        </dl>
      </section>

      <section v-if="copy.loan">
        <h3>Empréstimo</h3>
        <dl>
          <dt>Para quem</dt>
          <dd>{{ copy.loan.recipient }}</dd>
          <dt>Emprestado em</dt>
          <dd>{{ formatDate(copy.loan.lentOn) }}</dd>
          <dt>Devolução prevista</dt>
          <dd>{{ copy.loan.dueOn ? formatDate(copy.loan.dueOn) : 'Sem prazo definido' }}</dd>
          <dt>Situação</dt>
          <dd>{{ copy.loan.status && STATUS_LABELS[copy.loan.status] }}</dd>
          <template v-if="copy.loan.note">
            <dt>Observação</dt>
            <dd>{{ copy.loan.note }}</dd>
          </template>
        </dl>
      </section>

      <div v-if="copy.removal" class="actions">
        <button type="button" class="button primary" :disabled="isRestoring" @click="bringBack">
          Restaurar exemplar
        </button>
      </div>
      <div v-else class="actions">
        <button v-if="copy.loan" type="button" class="button primary" @click="isReturning = true">
          Registrar devolução
        </button>
        <RouterLink v-else :to="{ name: 'lend-copy', params: { id } }" class="button primary">
          <ButtonContent icon="people" label="Emprestar" />
        </RouterLink>
        <RouterLink :to="{ name: 'edit-copy', params: { id } }" class="button">Editar</RouterLink>
      </div>

      <section v-if="edition.length">
        <h3>Sobre esta edição</h3>
        <dl>
          <template v-for="detail in edition" :key="detail.label">
            <dt>{{ detail.label }}</dt>
            <dd>{{ detail.value }}</dd>
          </template>
        </dl>
      </section>

      <section v-if="purchase.length">
        <h3>Dados da compra</h3>
        <dl>
          <template v-for="detail in purchase" :key="detail.label">
            <dt>{{ detail.label }}</dt>
            <dd>{{ detail.value }}</dd>
          </template>
        </dl>
      </section>

      <section v-if="series">
        <h3>Série</h3>
        <p>{{ series }}</p>
      </section>

      <!-- Collections are hidden for now
      <section v-if="copy.collections.length">
        <h3>Minhas coleções</h3>
        <ul class="collections">
          <li v-for="collection in copy.collections" :key="collection.id">
            <RouterLink :to="{ name: 'collection', params: { id: collection.id } }" class="button">
              {{ collection.name }}
            </RouterLink>
          </li>
        </ul>
      </section>
      -->

      <section v-if="copy.notes">
        <h3>Minhas observações</h3>
        <p class="notes">{{ copy.notes }}</p>
      </section>

      <button v-if="!copy.removal" type="button" class="button remove" @click="isRemoving = true">
        Remover do acervo
      </button>
    </div>

    <RemoveCopyDialog
      v-if="isRemoving"
      :copy="copy"
      @close="isRemoving = false"
      @removed="leaveAfterRemoval"
    />
    <ReturnCopyDialog
      v-if="isReturning && copy.loan"
      :copy="{ ...copy, id }"
      :loan="copy.loan"
      @close="isReturning = false"
      @returned="finishReturn"
    />
  </div>
</template>

<style scoped>
/* The stamp of a lent book, across its cover */
.cover-frame {
  position: relative;
}

.rubber-stamp {
  position: absolute;
  top: 50%;
  left: 50%;
  translate: -50% -50%;
  rotate: -16deg;
  padding: 4px 14px;
  border: 5px double #fdf6e3;
  border-radius: 10px;
  background: rgb(150 24 24 / 88%);
  box-shadow: 0 4px 10px rgb(0 0 0 / 35%);
  color: #fdf6e3;
  font-size: var(--text-title);
  font-weight: 700;
  letter-spacing: 2px;
  text-transform: uppercase;
  white-space: nowrap;
}

@media (prefers-reduced-motion: no-preference) {
  /* It comes from far and hits the cover, after the screen has changed */
  .rubber-enter-active {
    transition:
      transform 0.25s 0.6s cubic-bezier(0.6, 0, 0.9, 0.4),
      opacity 0.2s 0.6s;
  }

  .rubber-leave-active {
    transition:
      transform 0.4s ease-in,
      opacity 0.4s;
  }

  .rubber-enter-from {
    opacity: 0;
    transform: scale(3.5);
  }

  .rubber-leave-to {
    opacity: 0;
    transform: translateY(-60px) scale(1.4);
  }

  .struck {
    animation: struck 0.3s 0.85s;
  }
}

@keyframes struck {
  25% {
    transform: translate(-5px, 3px) rotate(-1.5deg);
  }

  55% {
    transform: translate(4px, -2px) rotate(1deg);
  }

  80% {
    transform: translate(-2px, 1px);
  }
}

/* The mark of the situation is stamped on the book, and lifted from it */
@media (prefers-reduced-motion: no-preference) {
  .stamp-enter-active {
    transition:
      transform 0.25s ease-out,
      opacity 0.25s;
  }

  .stamp-leave-active {
    transition:
      transform 0.18s ease-in,
      opacity 0.18s;
  }

  .stamp-enter-from {
    opacity: 0;
    transform: scale(1.6) rotate(-8deg);
  }

  .stamp-leave-to {
    opacity: 0;
    transform: translateY(-14px);
  }
}

.open-book {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  margin-top: 20px;
  border: 1px solid var(--color-line);
  border-radius: 20px;
  background: var(--color-surface);
  box-shadow: var(--shadow);
  overflow-wrap: anywhere;
}

.page {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 28px;
}

/* The fold in the middle of the book */
.cover-page {
  align-items: center;
  box-shadow: inset -14px 0 18px -16px rgb(0 0 0 / 55%);
  text-align: center;
}

.title {
  font-size: var(--text-title);
  line-height: 1.2;
}

.badge {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 16px;
  border-radius: var(--radius-control);
  background: color-mix(in srgb, var(--color-text) 8%, transparent);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
}

h3 {
  margin-bottom: 8px;
  border-bottom: 1px solid var(--color-line);
  font-size: var(--text-large);
}

dl {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 4px 28px;
}

dt {
  color: var(--color-text-muted);
}

.collections {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  list-style: none;
}

.collections .button {
  padding: 6px 16px;
}

.notes {
  font-style: italic;
  white-space: pre-line;
}

.remove {
  align-self: flex-end;
  margin-top: auto;
}
</style>
