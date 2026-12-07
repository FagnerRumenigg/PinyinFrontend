<script setup lang="ts">
import { RouterView } from 'vue-router'

import AppHeader from '@/components/AppHeader.vue'
import AppSidebar from '@/components/AppSidebar.vue'
</script>

<template>
  <div class="app">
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
