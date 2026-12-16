import type { IconName } from '@/components/AppIcon.vue'

export interface MenuItem {
  name: string
  path: string
  label: string
  icon: IconName
}

export const MENU_ITEMS: MenuItem[] = [
  { name: 'library', path: '/', label: 'Minha biblioteca', icon: 'book' },
  { name: 'registry', path: '/cadastros', label: 'Cadastros', icon: 'list' },
  // Collections are hidden for now
  // { name: 'collections', path: '/colecoes', label: 'Coleções', icon: 'layers' },
  { name: 'wishes', path: '/quero-comprar', label: 'Quero comprar', icon: 'cart' },
  { name: 'loans', path: '/emprestados', label: 'Emprestados', icon: 'people' },
  { name: 'history', path: '/historico', label: 'Histórico do acervo', icon: 'history' },
  { name: 'help', path: '/como-fazer', label: 'Como fazer', icon: 'help' },
  { name: 'settings', path: '/configuracoes', label: 'Configurações', icon: 'gear' },
]
