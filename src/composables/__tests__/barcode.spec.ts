import { afterEach, describe, expect, it, vi } from 'vitest'

import { stubCanvas } from '@/testing/canvas'

import { readIsbn } from '../barcode'

const { readBarcodes } = vi.hoisted(() => ({
  readBarcodes: vi.fn<() => Promise<{ text: string }[]>>(),
}))
vi.mock('zxing-wasm/reader', () => ({ readBarcodes, prepareZXingModule: () => {} }))
vi.mock('zxing-wasm/reader/zxing_reader.wasm?url&inline', () => ({
  default: 'data:application/wasm;base64,AA==',
}))

const photo = new File(['abc'], 'codigo.jpg', { type: 'image/jpeg' })

describe('barcode', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('takes the ISBN among the codes of the back cover', async () => {
    stubCanvas()
    readBarcodes.mockResolvedValue([{ text: '7891234567895' }, { text: '9788581050485' }])

    await expect(readIsbn(photo)).resolves.toBe('9788581050485')
  })

  it('reads nothing from a code that is not of a book', async () => {
    stubCanvas()
    readBarcodes.mockResolvedValue([{ text: '7891234567895' }])

    await expect(readIsbn(photo)).resolves.toBeNull()
  })
})
