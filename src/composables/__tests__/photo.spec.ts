import { afterEach, describe, expect, it, vi } from 'vitest'

import { stubCanvas } from '@/testing/canvas'

import { openPhoto, toCoverImage } from '../photo'

const { heicTo } = vi.hoisted(() => ({
  heicTo: vi.fn<() => Promise<{ width: number; height: number; close: () => void }>>(),
}))
vi.mock('heic-to/csp', () => ({ heicTo }))

describe('photo', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('converts the HEIC of an iPhone, even without a type', async () => {
    stubCanvas()
    heicTo.mockResolvedValue({ width: 100, height: 100, close: () => {} })

    await expect(openPhoto(new File(['abc'], 'IMG_1.HEIC'))).resolves.toContain('data:image/jpeg')
    expect(heicTo).toHaveBeenCalled()
  })

  it('refuses what is not a photo or is too large', async () => {
    const text = new File(['abc'], 'lista.txt', { type: 'text/plain' })
    const huge = new File([new Uint8Array(20 * 1024 * 1024 + 1)], 'a.jpg', { type: 'image/jpeg' })

    await expect(openPhoto(text)).rejects.toThrow('Use uma foto')
    await expect(openPhoto(huge)).rejects.toThrow('no máximo 20 MB')
  })

  it('keeps the cover small, in the proportion of a book', () => {
    const toDataUrl = stubCanvas()
    const framed = document.createElement('canvas')
    framed.width = 1600
    framed.height = 2400

    const cover = toCoverImage(framed)

    const saved = toDataUrl.mock.contexts[0] as HTMLCanvasElement
    expect([saved.width, saved.height]).toEqual([600, 900])
    expect(cover).toEqual({ contentType: 'image/jpeg', data: 'YWJj' })
  })
})
