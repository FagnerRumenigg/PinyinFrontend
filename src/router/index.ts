import type { Component } from 'vue'
import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'

import ComingSoonView from '@/views/ComingSoonView.vue'
import LibraryView from '@/views/LibraryView.vue'
import SettingsView from '@/views/SettingsView.vue'

import { MENU_ITEMS } from './menu'

const SCREENS: Record<string, Component> = {
  library: LibraryView,
  settings: SettingsView,
}

export const routes: RouteRecordRaw[] = MENU_ITEMS.map(({ name, path, label }) => ({
  name,
  path,
  component: SCREENS[name] ?? ComingSoonView,
  meta: { title: label },
}))

// Hash history also works when the desktop app loads the page from a local file
const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

export default router
