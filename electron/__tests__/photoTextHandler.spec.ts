import { describe, expect, it, vi } from 'vitest'

import type { PhotoPixels, RecognizedLine } from '@/types/photoText'

import { createPhotoTextHandler } from '../photoTextHandler'

const photo = { width: 2, height: 1, data: new Uint8Array(8) }

describe('photo text handler', () => {
  it('answers with the lines the reader found', async () => {
    const lines = [{ text: 'Friday' }] as RecognizedLine[]
    const handler = createPhotoTextHandler({
      read: vi.fn<(photo: PhotoPixels) => Promise<RecognizedLine[]>>().mockResolvedValue(lines),
    })

    await expect(handler(photo)).resolves.toEqual({ ok: true, data: lines })
  })

  it.each([
    ['without pixels', { width: 2, height: 1 }],
    ['with pixels of another size', { width: 2, height: 2, data: new Uint8Array(8) }],
    ['with a side that is not a number', { width: '2', height: 1, data: new Uint8Array(8) }],
    ['too big', { width: 9000, height: 1, data: new Uint8Array(36000) }],
    ['that is not even an object', 'foto'],
  ])('refuses a photo %s, without bothering the reader', async (_case, value) => {
    const reader = { read: vi.fn<(photo: PhotoPixels) => Promise<RecognizedLine[]>>() }

    const reply = await createPhotoTextHandler(reader)(value)

    expect(reply).toMatchObject({ ok: false, error: { message: 'Pedido inválido.' } })
    expect(reader.read).not.toHaveBeenCalled()
  })

  it('tells only that the photo could not be read when the reader fails', async () => {
    const handler = createPhotoTextHandler({
      read: vi
        .fn<(photo: PhotoPixels) => Promise<RecognizedLine[]>>()
        .mockRejectedValue(new Error('C:\\segredo\\modelo.onnx')),
    })

    await expect(handler(photo)).resolves.toEqual({
      ok: false,
      error: { message: 'Não foi possível ler o texto da foto.', fields: [], isUnavailable: false },
    })
  })
})
