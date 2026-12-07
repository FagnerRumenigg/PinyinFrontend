<script setup lang="ts">
import AppIcon from './AppIcon.vue'

// Search and registration are connected in their own tasks
</script>

<template>
  <header>
    <div class="search">
      <AppIcon name="search" />
      <input
        type="search"
        aria-label="Pesquisar no meu acervo"
        placeholder="Pesquisar no meu acervo por título ou ISBN"
        title="Em breve"
        disabled
      />
    </div>
    <button type="button" title="Em breve" disabled>
      <AppIcon name="plus" />
      Adicionar
    </button>
  </header>
</template>

<style scoped>
header {
  display: flex;
  gap: 40px;
}

.search {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 12px;
  padding: 14px 20px;
  border: 1px solid var(--color-text-muted);
  border-radius: 10px;
  background: var(--color-surface);
}

input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: none;
}

button {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 24px;
  border: 0;
  border-radius: 10px;
  background: var(--color-primary);
  color: var(--color-on-primary);
}
</style>
