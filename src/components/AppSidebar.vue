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
  background: var(--color-masthead);
  color: var(--color-masthead-text);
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
  border-radius: var(--radius-control);
  color: inherit;
  text-decoration: none;
}

a:hover {
  background: color-mix(in srgb, var(--color-masthead-text) 10%, transparent);
}

a:focus-visible {
  outline-color: var(--color-masthead-text);
}

/* The current place is marked like a bookmark: a strip on the edge and a light that fades */
a.current {
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--color-masthead-text) 14%, var(--color-masthead-current)),
    var(--color-masthead-current) 70%
  );
  box-shadow: inset 4px 0 0 var(--color-masthead-text);
  color: var(--color-masthead-current-text);
  font-weight: 700;
}
</style>
