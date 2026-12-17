import { describe, expect, it } from 'vitest'

import type { CopySummary } from '@/types/copy'

import { columnsOf, groupBySeries } from '../groupBySeries'

function copy(id: number, series: string | null): CopySummary {
  return { id, title: `Livro ${id}`, series, editionName: null } as CopySummary
}

describe('columnsOf', () => {
  it('puts each collection in a column and the books outside one together', () => {
    const entries = groupBySeries([
      copy(1, null),
      copy(2, 'Soul Eater'),
      copy(3, 'Soul Eater'),
      copy(4, 'Duna'),
      copy(5, null),
      copy(6, 'Monster'),
      copy(7, 'Monster'),
    ])

    const columns = columnsOf(entries).map((column) =>
      column.flatMap(({ copies }) => copies.map(({ id }) => id)),
    )

    // A series of a single volume is a loose book like any other
    expect(columns).toEqual([[1], [2, 3], [4, 5], [6, 7]])
  })

  it('has no column when there are no books', () => {
    expect(columnsOf([])).toEqual([])
  })
})
