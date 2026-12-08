<script setup lang="ts">
import { useUpdates } from '@/composables/useUpdates'

import UpdateNotice from './UpdateNotice.vue'

const updates = useUpdates()
</script>

<template>
  <aside v-if="updates?.hasNews.value && updates.snapshot.value" aria-label="Atualização">
    <UpdateNotice
      :state="updates.snapshot.value.state"
      @download="updates.download()"
      @install="updates.install()"
      @later="updates.dismiss()"
    />
  </aside>
</template>

<style scoped>
aside {
  position: sticky;
  top: 0;
  z-index: 10;
  padding: 12px 40px;
  border-bottom: 2px solid var(--color-emphasis);
  background: var(--color-surface);
}
</style>
