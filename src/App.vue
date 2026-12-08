<script setup lang="ts">
import { RouterView } from 'vue-router'

import AppHeader from '@/components/AppHeader.vue'
import AppSidebar from '@/components/AppSidebar.vue'
import StartupFailure from '@/components/StartupFailure.vue'
import { useServiceStatus } from '@/composables/useServiceStatus'

const { status, check } = useServiceStatus()

check()
</script>

<template>
  <p v-if="status === 'checking'" class="opening" role="status">Abrindo sua biblioteca…</p>
  <StartupFailure v-else-if="status === 'unavailable'" @retry="check" />
  <div v-else class="app">
    <AppSidebar />
    <div class="content">
      <AppHeader />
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
  display: grid;
  grid-template-columns: 250px 1fr;
  min-height: 100vh;
}

.content {
  min-width: 0;
  padding: 18px 40px 40px;
}

main {
  margin-top: 36px;
}
</style>
