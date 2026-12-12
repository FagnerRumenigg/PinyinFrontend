import { copyCountLabel } from './collectionLabels'

export function rowCountLabel(count: number): string {
  return count === 1 ? '1 prateleira' : `${count} prateleiras`
}

/** "3 prateleiras · 12 exemplares" */
export function shelfSummary(rowCount: number, copyCount: number): string {
  return `${rowCountLabel(rowCount)} · ${copyCountLabel(copyCount)}`
}

export function rowLabel(position: number): string {
  return `Prateleira ${position}`
}
