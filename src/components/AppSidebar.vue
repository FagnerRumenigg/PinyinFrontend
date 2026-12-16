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
  padding: 24px 9px;
  background: var(--color-sidebar);
  color: var(--color-sidebar-text);
}

.brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  margin-bottom: 20px;
  font-size: var(--text-title);
  font-weight: 700;
}

.brand::after {
  content: '';
  width: 135px;
  height: 2px;
  margin-top: 14px;
  background: var(--color-accent);
}

.brand-icon {
  width: 56px;
  height: 44px;
}

a {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 15px;
  border-radius: 10px;
  color: inherit;
  text-decoration: none;
}

a:focus-visible {
  outline-color: var(--color-sidebar-text);
}

a.current {
  background: var(--color-selected);
  color: var(--color-selected-text);
  font-weight: 600;
}
</style>
