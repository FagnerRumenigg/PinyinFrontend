import type { CopySummary } from '@/types/copy'

export interface ShelfEntry {
  series: string | null
  copies: CopySummary[]
}

/** Joins neighbours of the same series; the back-end already sends them together and in order. */
export function groupBySeries(copies: CopySummary[]): ShelfEntry[] {
  const entries: ShelfEntry[] = []
  for (const copy of copies) {
    const previous = entries[entries.length - 1]
    if (copy.series && previous?.series === copy.series) {
      previous.copies.push(copy)
    } else {
      entries.push({ series: copy.series, copies: [copy] })
    }
  }
  return entries
}
