import { describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/api/ApiError'
import type { Backend } from '@/api/Backend'
import { createHttpBackend } from '@/api/httpBackend'
import { createHttpClient } from '@/api/httpClient'
import type { CopyRequest } from '@/types/copy'

import { createHandlers } from '../handlers'

const REQUEST: CopyRequest = {
  title: 'Duna',
  type: null,
  authors: ['Frank Herbert'],
  publisher: null,
  language: null,
  format: null,
  isbn: null,
  series: null,
  volume: null,
  acquiredOn: null,
  notes: null,
}

function fakeBackend() {
  return {
    listCopies: vi.fn<Backend['listCopies']>(),
    getCopy: vi.fn<Backend['getCopy']>(),
    createCopy: vi.fn<Backend['createCopy']>(),
    updateCopy: vi.fn<Backend['updateCopy']>(),
    searchSeries: vi.fn<Backend['searchSeries']>(),
    checkService: vi.fn<Backend['checkService']>(),
    listRemovals: vi.fn<Backend['listRemovals']>(),
    removeCopy: vi.fn<Backend['removeCopy']>(),
    restoreCopy: vi.fn<Backend['restoreCopy']>(),
  }
}

describe('desktop handlers', () => {
  it('passes on only the known fields', async () => {
    const backend = fakeBackend()

    await createHandlers(backend).updateCopy(7, { ...REQUEST, id: 99, extra: 'x' })

    expect(backend.updateCopy).toHaveBeenCalledWith(7, REQUEST)
  })

  it.each([
    ['getCopy', ['../series']],
    ['getCopy', [-1]],
    ['listCopies', [0.5, '']],
    ['listCopies', [0, '', { sort: 'PRICE', size: 10 }]],
    ['listCopies', [0, '', { sort: 'TITLE', size: '10' }]],
    ['searchSeries', [{}]],
    ['createCopy', [{ ...REQUEST, authors: [1] }]],
    ['createCopy', [{ ...REQUEST, type: 'OTHER' }]],
    ['createCopy', [null]],
  ] as const)('refuses an unexpected %s request', async (operation, args) => {
    const backend = fakeBackend()

    const reply = await createHandlers(backend)[operation](...args)

    expect(reply).toMatchObject({ ok: false, error: { message: 'Pedido inválido.' } })
    expect(backend[operation]).not.toHaveBeenCalled()
  })

  it('turns the errors of the back-end into data', async () => {
    const backend = fakeBackend()
    backend.getCopy.mockRejectedValue(new ApiError('Fora do ar.', [], true))

    const reply = await createHandlers(backend).getCopy(1)

    expect(reply).toEqual({
      ok: false,
      error: { message: 'Fora do ar.', fields: [], isUnavailable: true },
    })
  })

  it('sends the token only from the main process', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response('{}'))
    vi.stubGlobal('fetch', fetchMock)
    const http = createHttpClient('http://127.0.0.1:1', { Authorization: 'Bearer secret' })

    await createHandlers(createHttpBackend(http)).createCopy(REQUEST)

    expect(fetchMock.mock.calls[0]?.[0]).toBe('http://127.0.0.1:1/copies')
    expect(fetchMock.mock.calls[0]?.[1]?.headers).toEqual({
      Authorization: 'Bearer secret',
      'Content-Type': 'application/json',
    })
    vi.unstubAllGlobals()
  })

  it('refuses a departure or a search with unexpected values', async () => {
    const removeCopy = vi.fn<Backend['removeCopy']>()
    const listRemovals = vi.fn<Backend['listRemovals']>()
    const handlers = createHandlers({ removeCopy, listRemovals } as unknown as Backend)

    const departure = await handlers.removeCopy(1, { removedOn: '2026-11-17', reason: 'STOLEN' })
    const search = await handlers.listRemovals({ page: 0, query: '', reason: null, sort: 'PRICE' })

    expect(departure.ok).toBe(false)
    expect(search.ok).toBe(false)
    expect(removeCopy).not.toHaveBeenCalled()
    expect(listRemovals).not.toHaveBeenCalled()
  })
})
