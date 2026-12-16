import type { CopySummary } from '@/types/copy'

import { seriesLabel } from './copyDetails'

export interface ShelfEntry {
  series: string | null
  copies: CopySummary[]
}

/** Two volumes or more of a series, to be shown as one collection. */
export function isCollection({ series, copies }: ShelfEntry): boolean {
  return !!series && copies.length > 1
}

/** Joins neighbours of the same series; the back-end already sends them together and in order. */
export function groupBySeries(copies: CopySummary[]): ShelfEntry[] {
  const entries: ShelfEntry[] = []
  for (const copy of copies) {
    const previous = entries[entries.length - 1]
    const series = copy.series && seriesLabel(copy.series, copy.editionName)
    if (series && previous?.series === series) {
      previous.copies.push(copy)
    } else {
      entries.push({ series, copies: [copy] })
    }
  }
  return entries
}
