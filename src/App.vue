<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router'

import AppHeader from '@/components/AppHeader.vue'
import AppMasthead from '@/components/AppMasthead.vue'
import AppNotice from '@/components/AppNotice.vue'
import StartupFailure from '@/components/StartupFailure.vue'
import UpdateBanner from '@/components/UpdateBanner.vue'
import WelcomeTour from '@/components/WelcomeTour.vue'
import { useServiceStatus } from '@/composables/useServiceStatus'

const route = useRoute()
const { status, check } = useServiceStatus()

check()
</script>

<template>
  <!-- Outside the screens: a fix can be installed even if the library does not open.
       The settings already show it. -->
  <UpdateBanner v-if="route.name !== 'settings'" />
  <p v-if="status === 'checking'" class="opening" role="status">Abrindo sua biblioteca…</p>
  <StartupFailure v-else-if="status === 'unavailable'" @retry="check" />
  <div v-else class="app">
    <AppMasthead />
    <WelcomeTour />
    <div class="content">
      <AppHeader />
      <AppNotice />
      <main>
        <RouterView />
      </main>
    </div>
  </div>
</template>

<style scoped>
.opening {
  display: grid;
  place-content: center;
  min-height: 100vh;
}

.app {
  min-height: 100vh;
}

.content {
  max-width: 1540px;
  margin: 0 auto;
  padding: 24px 38px 48px;
}

main {
  margin-top: 28px;
}
</style>
