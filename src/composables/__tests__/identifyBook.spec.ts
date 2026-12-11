import { afterEach, describe, expect, it, vi } from 'vitest'

import { identifyBook } from '../identifyBook'

const { readIsbn, readText } = vi.hoisted(() => ({
  readIsbn: vi.fn<() => Promise<string | null>>(),
  readText: vi.fn<() => Promise<{ text: string; lines: unknown[] }>>(),
}))
vi.mock('../barcode', () => ({ readIsbn }))
vi.mock('../textReader', () => ({ readText }))
vi.mock('../photo', () => ({ drawPhoto: async () => document.createElement('canvas') }))

const photo = new File(['abc'], 'livro.jpg', { type: 'image/jpeg' })

describe('identifyBook', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('trusts the barcode first, without reading any text', async () => {
    readIsbn.mockResolvedValue('9788581050485')

    await expect(identifyBook(photo)).resolves.toEqual({ by: 'barcode', isbn: '9788581050485' })
    expect(readText).not.toHaveBeenCalled()
  })

  it('uses an ISBN written in the text when the barcode cannot be read', async () => {
    readIsbn.mockResolvedValue(null)
    readText.mockResolvedValue({ text: 'ISBN 978-85-8105-048-5', lines: [] })

    await expect(identifyBook(photo)).resolves.toEqual({ by: 'text', isbn: '9788581050485' })
  })

  it('falls back to the title of the cover', async () => {
    readIsbn.mockResolvedValue(null)
    readText.mockResolvedValue({
      text: 'O ILUMINADO',
      lines: [{ text: 'O ILUMINADO', height: 100, confidence: 90 }],
    })

    await expect(identifyBook(photo)).resolves.toEqual({ by: 'title', title: 'O ILUMINADO' })
  })

  it('says nothing when the photo has no code, no ISBN and no title', async () => {
    readIsbn.mockResolvedValue(null)
    readText.mockResolvedValue({ text: '', lines: [] })

    await expect(identifyBook(photo)).resolves.toBeNull()
  })
})
