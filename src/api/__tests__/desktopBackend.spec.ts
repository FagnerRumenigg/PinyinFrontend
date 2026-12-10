import { describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'

import type { Collection } from '@/types/collection'
import type { DesktopBridge } from '@/types/desktop'

import { ApiError } from '../ApiError'
import { createDesktopBackend } from '../desktopBackend'

describe('desktop backend', () => {
  it('returns the data replied by the main process', async () => {
    const searchSeries = vi.fn<DesktopBridge['searchSeries']>(async () => ({ ok: true, data: [] }))
    const backend = createDesktopBackend({ searchSeries } as unknown as DesktopBridge)

    await expect(backend.searchSeries('lock')).resolves.toEqual([])
    expect(searchSeries).toHaveBeenCalledWith('lock')
  })

  it('rebuilds the error with its fields', async () => {
    const fields = [{ field: 'title', message: 'O título é obrigatório.' }]
    const getCopy = async () => ({
      ok: false as const,
      error: { message: 'Há campos inválidos.', fields, isUnavailable: false },
    })
    const backend = createDesktopBackend({ getCopy } as unknown as DesktopBridge)

    const error = await backend.getCopy(1).catch((reason: unknown) => reason)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ message: 'Há campos inválidos.', fields })
  })

  it('sends plain data, since a reactive object cannot cross to the other process', async () => {
    // The real bridge copies its arguments the same way
    const addToCollection = vi.fn<DesktopBridge['addToCollection']>(async (...args) => {
      structuredClone(args)
      return { ok: true, data: {} as Collection }
    })
    const backend = createDesktopBackend({ addToCollection } as unknown as DesktopBridge)

    await backend.addToCollection(1, reactive([2, 3]))

    expect(addToCollection).toHaveBeenCalledWith(1, [2, 3])
  })
})
