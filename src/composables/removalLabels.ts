import type { RemovalReason, RemovalSort } from '@/types/removal'

export const REASON_LABELS: Record<RemovalReason, string> = {
  DONATED: 'Doado',
  SOLD: 'Vendido',
  LOST: 'Perdido',
}

export const REASONS = Object.keys(REASON_LABELS) as RemovalReason[]

export const REMOVAL_SORT_OPTIONS: { value: RemovalSort; label: string }[] = [
  { value: 'RECENT', label: 'Saídas mais recentes' },
  { value: 'OLDEST', label: 'Saídas mais antigas' },
  { value: 'TITLE', label: 'Título: A–Z' },
]
