<script setup lang="ts">
import { watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import { useMenuCounts } from '@/composables/useMenuCounts'
import { MENU_ITEMS } from '@/router/menu'

import AppIcon from './AppIcon.vue'

const route = useRoute()
const { library, loans, refresh } = useMenuCounts()

const places = MENU_ITEMS.filter((item) => !item.tool)
const tools = MENU_ITEMS.filter((item) => item.tool)

const counts = { library, loans } as const

function countOf(name: string) {
  return counts[name as keyof typeof counts]?.value ?? null
}

// A search or a page of the same screen does not change the numbers
watch(() => route.path, refresh, { immediate: true })
</script>

<template>
  <header class="masthead">
    <RouterLink to="/" class="brand" aria-label="Biblioteca do Fagner, ir para a minha biblioteca">
      <span class="logo" aria-hidden="true" />
    </RouterLink>
    <nav aria-label="Menu principal">
      <RouterLink
        v-for="item in places"
        :key="item.name"
        :to="item.path"
        :class="{ current: route.meta.menu === item.name }"
      >
        <AppIcon :name="item.icon" />
        {{ item.label }}
        <span v-if="countOf(item.name)" class="count">{{ countOf(item.name) }}</span>
      </RouterLink>
    </nav>
    <nav class="tools" aria-label="Ajuda e configurações">
      <RouterLink
        v-for="item in tools"
        :key="item.name"
        :to="item.path"
        :class="{ current: route.meta.menu === item.name }"
        :title="item.label"
      >
        <AppIcon :name="item.icon" />
        <span class="tool-label">{{ item.label }}</span>
      </RouterLink>
    </nav>
  </header>
</template>

<style scoped>
.masthead {
  position: sticky;
  top: 0;
  z-index: 7;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 22px;
  height: 76px;
  padding: 0 36px;
  background: var(--color-masthead);
  color: var(--color-masthead-text);
}

.brand {
  flex: 0 0 250px;
  color: inherit;
}

/* The logo is a drawing with a single color: it takes the one of the menu, in any palette */
.logo {
  display: block;
  width: 100%;
  aspect-ratio: 720 / 124;
  background: var(--color-masthead-text);
  mask: url('@/assets/logo.png') center / contain no-repeat;
}

nav {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 100%;
  min-width: 0;
}

.tools {
  flex: none;
}

a {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 100%;
  padding: 0 12px;
  border-bottom: 4px solid transparent;
  color: inherit;
  font-size: var(--text-small);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
}

a :deep(svg) {
  width: 18px;
  height: 18px;
}

a:hover {
  background: color-mix(in srgb, var(--color-masthead-text) 10%, transparent);
}

a:focus-visible {
  outline-color: var(--color-masthead-text);
  outline-offset: -3px;
}

/* The current place is a tab of the bar, with a strip under it like the page of a catalog */
a.current {
  border-bottom-color: var(--color-choice-mark);
  background: var(--color-masthead-current);
  color: var(--color-masthead-current-text);
  font-weight: 700;
}

.count {
  min-width: 22px;
  padding: 1px 6px;
  background: color-mix(in srgb, var(--color-masthead-text) 22%, transparent);
  border-radius: var(--radius-control);
  font-size: var(--text-small);
  text-align: center;
}

@media (max-width: 1320px) {
  .tool-label {
    display: none;
  }
}

@media (max-width: 1120px) {
  .masthead {
    padding: 0 22px;
    gap: 12px;
  }

  .brand {
    flex-basis: 200px;
  }

  nav a :deep(svg) {
    display: none;
  }

  .tools a :deep(svg) {
    display: block;
  }
}

/* A narrow window: the brand and the tools on top, the menu below them */
@media (max-width: 860px) {
  .masthead {
    flex-wrap: wrap;
    height: auto;
    padding: 0 16px;
  }

  .brand {
    flex-basis: 180px;
    padding: 14px 0;
  }

  .tools {
    height: 56px;
  }

  nav:not(.tools) {
    order: 3;
    flex-basis: 100%;
    flex-wrap: wrap;
    height: auto;
    padding-bottom: 8px;
  }

  nav:not(.tools) a {
    height: 40px;
  }
}
</style>
