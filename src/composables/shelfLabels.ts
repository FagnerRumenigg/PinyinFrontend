import type { ShelfRow } from '@/types/shelf'

import { copyCountLabel } from './collectionLabels'

export function rowCountLabel(count: number): string {
  return count === 1 ? '1 prateleira' : `${count} prateleiras`
}

/** "3 prateleiras · 12 exemplares" */
export function shelfSummary(rowCount: number, copyCount: number): string {
  return `${rowCountLabel(rowCount)} · ${copyCountLabel(copyCount)}`
}

type RowIdentity = Pick<ShelfRow, 'position' | 'name'>

/** What a level is called: the name the person gave it, or its number. */
export function rowLabel({ position, name }: RowIdentity): string {
  return name ?? `Prateleira ${position}`
}

/** The level inside a sentence: "prateleira 2" or "prateleira “Mangás”". */
export function rowReference({ position, name }: RowIdentity): string {
  return name ? `prateleira “${name}”` : `prateleira ${position}`
}
