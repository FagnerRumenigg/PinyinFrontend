import type { IconName } from '@/components/AppIcon.vue'

export interface MenuItem {
  name: string
  path: string
  label: string
  icon: IconName
  /** Shown apart, at the end of the menu, with the help and the settings. */
  tool?: boolean
}

export const MENU_ITEMS: MenuItem[] = [
  { name: 'library', path: '/', label: 'Minha biblioteca', icon: 'book' },
  { name: 'wishes', path: '/quero-comprar', label: 'Quero comprar', icon: 'cart' },
  { name: 'loans', path: '/emprestados', label: 'Emprestados', icon: 'people' },
  { name: 'registry', path: '/cadastros', label: 'Cadastros', icon: 'list' },
  // Collections are hidden for now
  // { name: 'collections', path: '/colecoes', label: 'Coleções', icon: 'layers' },
  { name: 'history', path: '/historico', label: 'Histórico', icon: 'history' },
  { name: 'help', path: '/como-fazer', label: 'Ajuda', icon: 'help', tool: true },
  { name: 'settings', path: '/configuracoes', label: 'Configurações', icon: 'gear', tool: true },
]
