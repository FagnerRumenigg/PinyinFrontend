import { afterEach, describe, expect, it, vi } from 'vitest'

import type { RecognizedLine } from '@/types/photoText'

import { identifyBook } from '../identifyBook'

const { readIsbn, readLines } = vi.hoisted(() => ({
  readIsbn: vi.fn<() => Promise<string | null>>(),
  readLines: vi.fn<() => Promise<RecognizedLine[]>>(),
}))
vi.mock('../barcode', () => ({ readIsbn }))
vi.mock('../photoText', () => ({ readLines }))
vi.mock('../photo', () => ({ drawPhoto: async () => document.createElement('canvas') }))

const photo = new File(['abc'], 'livro.jpg', { type: 'image/jpeg' })

function line(text: string, y: number, thickness = 60): RecognizedLine {
  return { text, score: 0.95, x: 300, y, length: 300, thickness, isVertical: false }
}

describe('identifyBook', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('trusts the barcode first, without reading any text', async () => {
    readIsbn.mockResolvedValue('9788581050485')

    await expect(identifyBook(photo)).resolves.toEqual([{ by: 'barcode', isbn: '9788581050485' }])
    expect(readLines).not.toHaveBeenCalled()
  })

  it('uses an ISBN written in the text when the barcode cannot be read', async () => {
    readIsbn.mockResolvedValue(null)
    readLines.mockResolvedValue([line('Copyright 2012', 100), line('ISBN 978-85-8105-048-5', 200)])

    await expect(identifyBook(photo)).resolves.toEqual([{ by: 'text', isbn: '9788581050485' }])
  })

  it('falls back to the titles of the spines, one entry for each title', async () => {
    readIsbn.mockResolvedValue(null)
    readLines.mockResolvedValue([
      line('SOUL EATER', 100),
      line('SOULEATER', 200),
      line('SOUL EATER', 300),
      line('NISEKOI 5', 400),
    ])

    await expect(identifyBook(photo)).resolves.toEqual([
      { by: 'title', title: 'SOUL EATER', volume: null, spines: 3 },
      { by: 'title', title: 'NISEKOI', volume: 5, spines: 1 },
    ])
  })

  it('takes a title read with a wrong letter as the same one', async () => {
    readIsbn.mockResolvedValue(null)
    readLines.mockResolvedValue([line('TERRA FORMARS', 100), line('TERKA FORMARS', 200)])

    await expect(identifyBook(photo)).resolves.toEqual([
      { by: 'title', title: 'TERRA FORMARS', volume: null, spines: 2 },
    ])
  })

  it('says nothing when the photo has no code, no ISBN and no title', async () => {
    readIsbn.mockResolvedValue(null)
    readLines.mockResolvedValue([])

    await expect(identifyBook(photo)).resolves.toEqual([])
  })
})
