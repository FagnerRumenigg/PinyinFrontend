import { createRouter, createWebHashHistory } from 'vue-router'

import LibraryView from '@/views/LibraryView.vue'

// Hash history also works when the desktop app loads the page from a local file
const router = createRouter({
  history: createWebHashHistory(),
  routes: [{ path: '/', name: 'library', component: LibraryView }],
})

export default router
