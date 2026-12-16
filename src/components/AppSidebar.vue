<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'

import { MENU_ITEMS } from '@/router/menu'

import AppIcon from './AppIcon.vue'

const route = useRoute()
</script>

<template>
  <aside>
    <p class="brand">
      <AppIcon name="book" class="brand-icon" />
      Biblioteca
    </p>
    <nav aria-label="Menu principal">
      <RouterLink
        v-for="item in MENU_ITEMS"
        :key="item.name"
        :to="item.path"
        :class="{ current: route.meta.menu === item.name }"
      >
        <AppIcon :name="item.icon" />
        {{ item.label }}
      </RouterLink>
    </nav>
  </aside>
</template>

<style scoped>
aside {
  display: flex;
  flex-direction: column;
  padding: 24px 12px;
  background: var(--color-sidebar);
  color: var(--color-sidebar-text);
}

.brand {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  margin-bottom: 24px;
  font-size: var(--text-title);
  font-weight: 700;
}

.brand-icon {
  width: 30px;
  height: 30px;
}

nav {
  display: grid;
  gap: 4px;
}

a {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  border-radius: 12px;
  color: inherit;
  text-decoration: none;
}

a:hover {
  background: color-mix(in srgb, var(--color-sidebar-text) 10%, transparent);
}

a:focus-visible {
  outline-color: var(--color-sidebar-text);
}

a.current {
  background: var(--color-sidebar-current);
  color: var(--color-sidebar-current-text);
  font-weight: 700;
}
</style>
