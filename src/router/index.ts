import type { Component } from 'vue'
import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'

import AcquireWishView from '@/views/AcquireWishView.vue'
import AddCopyView from '@/views/AddCopyView.vue'
// Collections are hidden for now
// import AddToCollectionView from '@/views/AddToCollectionView.vue'
import AddWishView from '@/views/AddWishView.vue'
// Collections are hidden for now
// import CollectionView from '@/views/CollectionView.vue'
// import CollectionsView from '@/views/CollectionsView.vue'
import CopyDetailsView from '@/views/CopyDetailsView.vue'
import DeleteCopiesView from '@/views/DeleteCopiesView.vue'
import EditCopyView from '@/views/EditCopyView.vue'
import EditWishView from '@/views/EditWishView.vue'
import HistoryView from '@/views/HistoryView.vue'
import HowToView from '@/views/HowToView.vue'
import LendCopyView from '@/views/LendCopyView.vue'
import LibraryView from '@/views/LibraryView.vue'
import LoansView from '@/views/LoansView.vue'
// Collections are hidden for now
// import OrganizeCollectionView from '@/views/OrganizeCollectionView.vue'
import PlaceInShelfView from '@/views/PlaceInShelfView.vue'
import RegistryView from '@/views/RegistryView.vue'
import SettingsView from '@/views/SettingsView.vue'
import WishesView from '@/views/WishesView.vue'

import { animateNavigation } from './animation'
import { MENU_ITEMS } from './menu'

const SCREENS: Record<string, Component> = {
  library: LibraryView,
  registry: RegistryView,
  // Collections are hidden for now
  // collections: CollectionsView,
  wishes: WishesView,
  loans: LoansView,
  history: HistoryView,
  help: HowToView,
  settings: SettingsView,
}

const menuRoutes: RouteRecordRaw[] = MENU_ITEMS.map(({ name, path, label }) => ({
  name,
  path,
  component: SCREENS[name]!,
  meta: { title: label, menu: name },
}))

export const routes: RouteRecordRaw[] = [
  ...menuRoutes,
  // Screens outside the menu keep highlighted the item they belong to
  // Collections are hidden for now
  // {
  //   name: 'collection',
  //   path: '/colecoes/:id',
  //   component: CollectionView,
  //   meta: { menu: 'collections' },
  // },
  // {
  //   name: 'collection-add',
  //   path: '/colecoes/:id/adicionar',
  //   component: AddToCollectionView,
  //   meta: { menu: 'collections' },
  // },
  // {
  //   name: 'collection-organize',
  //   path: '/colecoes/:id/organizar',
  //   component: OrganizeCollectionView,
  //   meta: { menu: 'collections' },
  // },
  {
    name: 'shelf-place',
    path: '/estantes/colocar',
    component: PlaceInShelfView,
    meta: { menu: 'library' },
  },
  {
    name: 'delete-copies',
    path: '/excluir',
    component: DeleteCopiesView,
    meta: { menu: 'library' },
  },
  {
    name: 'wish-add',
    path: '/quero-comprar/adicionar',
    component: AddWishView,
    meta: { menu: 'wishes' },
  },
  {
    name: 'wish-edit',
    path: '/quero-comprar/:id/editar',
    component: EditWishView,
    meta: { menu: 'wishes' },
  },
  {
    name: 'wish-acquire',
    path: '/quero-comprar/:id/adquirir',
    component: AcquireWishView,
    meta: { menu: 'wishes' },
  },
  { name: 'add-copy', path: '/adicionar', component: AddCopyView, meta: { menu: 'library' } },
  { name: 'copy', path: '/exemplar/:id', component: CopyDetailsView, meta: { menu: 'library' } },
  {
    name: 'edit-copy',
    path: '/exemplar/:id/editar',
    component: EditCopyView,
    meta: { menu: 'library' },
  },
  {
    name: 'lend-copy',
    path: '/exemplar/:id/emprestar',
    component: LendCopyView,
    meta: { menu: 'library' },
  },
]

// Hash history also works when the desktop app loads the page from a local file
const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

animateNavigation(router)

export default router
