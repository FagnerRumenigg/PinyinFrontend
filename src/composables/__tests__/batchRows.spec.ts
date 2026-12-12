import { describe, expect, it } from 'vitest'

import type { CatalogEdition } from '@/types/catalog'

import { buildRows, isReady, requestOf, volumeProblem, volumesOf } from '../batchRows'
import type { PhotoReading } from '../usePhotoQueue'

const EDITION: CatalogEdition = {
  isbn: '9788535914849',
  title: 'A revolução dos bichos',
  authors: ['George Orwell'],
  publisher: 'Companhia das Letras',
  cover: null,
}

function reading(changes: Partial<PhotoReading>): PhotoReading {
  return { key: 1, fileName: 'foto.jpg', status: 'missing', ...changes }
}

describe('buildRows', () => {
  it('selects only what the catalog confirmed', () => {
    const rows = buildRows([
      reading({ key: 1, status: 'found', edition: EDITION, isbn: EDITION.isbn, by: 'barcode' }),
      reading({ key: 2, status: 'missing', title: 'NISEKOI', volume: null, spines: 5 }),
    ])

    expect(rows.map(({ key, selected, title }) => ({ key, selected, title }))).toEqual([
      { key: 1, selected: true, title: 'A revolução dos bichos' },
      { key: 2, selected: false, title: 'NISEKOI' },
    ])
    expect(rows[0]).toMatchObject({
      isInCatalog: true,
      isbn: EDITION.isbn,
      authors: ['George Orwell'],
    })
    expect(rows[1]).toMatchObject({
      isInCatalog: false,
      isbn: null,
      volumeFrom: '1',
      volumeTo: '5',
    })
  })

  it('starts with the closest of the books a title may be', () => {
    const other = { ...EDITION, isbn: '9788535914850', title: 'Outra' }
    const [row] = buildRows([
      reading({ status: 'choosing', title: 'Revolução', candidates: [EDITION, other] }),
    ])

    expect(row).toMatchObject({
      selected: true,
      title: EDITION.title,
      candidates: [EDITION, other],
    })
  })

  it('leaves out what is not a book yet', () => {
    expect(
      buildRows([
        reading({ status: 'reading' }),
        reading({ status: 'unreadable' }),
        reading({ status: 'unavailable' }),
        reading({ status: 'added' }),
      ]),
    ).toEqual([])
  })

  it('keeps the ISBN of a barcode the catalog does not know, and the volume that was read', () => {
    const [row] = buildRows([reading({ isbn: '9788535914849', volume: 4, by: 'barcode' })])

    expect(row).toMatchObject({ isbn: '9788535914849', title: '', volumeFrom: '4', volumeTo: '' })
    expect(isReady(row!)).toBe(false)
  })
})

describe('volumes', () => {
  it('is one copy without a volume, one with it, or the whole range', () => {
    expect(volumesOf({ volumeFrom: '', volumeTo: '' })).toEqual([null])
    expect(volumesOf({ volumeFrom: '3', volumeTo: '' })).toEqual([3])
    expect(volumesOf({ volumeFrom: '2', volumeTo: '4' })).toEqual([2, 3, 4])
  })

  it('refuses what is not a sensible range', () => {
    expect(volumeProblem({ volumeFrom: '', volumeTo: '' })).toBeNull()
    expect(volumeProblem({ volumeFrom: '1', volumeTo: '13' })).toBeNull()
    expect(volumeProblem({ volumeFrom: 'a', volumeTo: '' })).toContain('inteiros')
    expect(volumeProblem({ volumeFrom: '0', volumeTo: '' })).toContain('inteiros')
    expect(volumeProblem({ volumeFrom: '', volumeTo: '4' })).toContain('inteiros')
    expect(volumeProblem({ volumeFrom: '5', volumeTo: '2' })).toContain('depois')
    expect(volumeProblem({ volumeFrom: '1', volumeTo: '500' })).toContain('No máximo')
  })
})

describe('requestOf', () => {
  const [row] = buildRows([reading({ status: 'found', edition: EDITION, isbn: EDITION.isbn })])

  it('keeps the ISBN of a single book', () => {
    expect(requestOf(row!, null, false)).toMatchObject({
      title: EDITION.title,
      isbn: EDITION.isbn,
      series: null,
      volume: null,
      authors: ['George Orwell'],
    })
  })

  it('makes a series of the volumes, without an ISBN that fits only one', () => {
    expect(requestOf(row!, 3, true)).toMatchObject({ isbn: null, series: EDITION.title, volume: 3 })
  })
})
