<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'

import { useWelcome } from '@/composables/useWelcome'

import WelcomeDialog from './WelcomeDialog.vue'

/** Puts the welcome on the screen when it is time for it. */
const router = useRouter()
const { isOpen, isFirstVisit, greetNewcomer, close } = useWelcome()

function register() {
  close()
  router.push({ name: 'add-copy' })
}

onMounted(greetNewcomer)
</script>

<template>
  <WelcomeDialog v-if="isOpen" :is-first-visit="isFirstVisit" @close="close" @register="register" />
</template>
