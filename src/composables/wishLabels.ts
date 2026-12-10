import type { DesiredEdition, WishSort, WishStatus } from '@/types/wish'

export const EDITION_OPTIONS: { value: DesiredEdition; label: string }[] = [
  { value: 'ANY', label: 'Qualquer edição' },
  { value: 'ILLUSTRATED', label: 'Edição ilustrada' },
]

export function editionLabel(edition: DesiredEdition | null): string {
  return EDITION_OPTIONS.find(({ value }) => value === edition)?.label ?? 'Edição a definir'
}

export const WISH_SORT_OPTIONS: { value: WishSort; label: string }[] = [
  { value: 'NEWEST', label: 'Mais recentes' },
  { value: 'OLDEST', label: 'Mais antigos' },
  { value: 'TITLE', label: 'Título: A–Z' },
]

export const WISH_TABS: { status: WishStatus; label: string; empty: string }[] = [
  { status: 'PENDING', label: 'Pendentes', empty: 'Você não tem desejos pendentes.' },
  { status: 'FULFILLED', label: 'Realizados', empty: 'Nenhum desejo foi realizado ainda.' },
  { status: 'ABANDONED', label: 'Desistidos', empty: 'Você não desistiu de nenhum desejo.' },
]
