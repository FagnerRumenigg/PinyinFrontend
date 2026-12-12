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
    summarizeSelection: vi.fn<Backend['summarizeSelection']>(),
    listSelectionIds: vi.fn<Backend['listSelectionIds']>(),
    getCopy: vi.fn<Backend['getCopy']>(),
    createCopy: vi.fn<Backend['createCopy']>(),
    updateCopy: vi.fn<Backend['updateCopy']>(),
    searchSeries: vi.fn<Backend['searchSeries']>(),
    lendCopy: vi.fn<Backend['lendCopy']>(),
    returnCopy: vi.fn<Backend['returnCopy']>(),
    listLoans: vi.fn<Backend['listLoans']>(),
    listLoanHistory: vi.fn<Backend['listLoanHistory']>(),
    suggestRecipients: vi.fn<Backend['suggestRecipients']>(),
    suggestValues: vi.fn<Backend['suggestValues']>(),
    listCollections: vi.fn<Backend['listCollections']>(),
    getCollection: vi.fn<Backend['getCollection']>(),
    createCollection: vi.fn<Backend['createCollection']>(),
    updateCollection: vi.fn<Backend['updateCollection']>(),
    deleteCollection: vi.fn<Backend['deleteCollection']>(),
    addToCollection: vi.fn<Backend['addToCollection']>(),
    removeFromCollection: vi.fn<Backend['removeFromCollection']>(),
    listShelves: vi.fn<Backend['listShelves']>(),
    getShelf: vi.fn<Backend['getShelf']>(),
    createShelf: vi.fn<Backend['createShelf']>(),
    updateShelf: vi.fn<Backend['updateShelf']>(),
    deleteShelf: vi.fn<Backend['deleteShelf']>(),
    addShelfRow: vi.fn<Backend['addShelfRow']>(),
    removeShelfRow: vi.fn<Backend['removeShelfRow']>(),
    placeInShelf: vi.fn<Backend['placeInShelf']>(),
    takeOutOfShelf: vi.fn<Backend['takeOutOfShelf']>(),
    arrangeShelf: vi.fn<Backend['arrangeShelf']>(),
    organizeShelf: vi.fn<Backend['organizeShelf']>(),
    getCoverTones: vi.fn<Backend['getCoverTones']>(),
    chooseCoverTones: vi.fn<Backend['chooseCoverTones']>(),
    applyCoverTones: vi.fn<Backend['applyCoverTones']>(),
    searchCatalog: vi.fn<Backend['searchCatalog']>(),
    findInCatalog: vi.fn<Backend['findInCatalog']>(),
    getCover: vi.fn<Backend['getCover']>(),
    saveCover: vi.fn<Backend['saveCover']>(),
    removeCover: vi.fn<Backend['removeCover']>(),
    checkService: vi.fn<Backend['checkService']>(),
    listRemovals: vi.fn<Backend['listRemovals']>(),
    removeCopy: vi.fn<Backend['removeCopy']>(),
    restoreCopy: vi.fn<Backend['restoreCopy']>(),
    listWishes: vi.fn<Backend['listWishes']>(),
    countWishes: vi.fn<Backend['countWishes']>(),
    getWish: vi.fn<Backend['getWish']>(),
    createWish: vi.fn<Backend['createWish']>(),
    updateWish: vi.fn<Backend['updateWish']>(),
    deleteWish: vi.fn<Backend['deleteWish']>(),
    abandonWish: vi.fn<Backend['abandonWish']>(),
    resumeWish: vi.fn<Backend['resumeWish']>(),
    acquireWish: vi.fn<Backend['acquireWish']>(),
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
    ['summarizeSelection', ['', { collectionId: '3' }]],
    ['listSelectionIds', ['', {}, { series: 3 }]],
    ['listCollections', [{ sort: 'OLDEST' }]],
    ['listCollections', [{ ids: ['1'] }]],
    ['listShelves', [-1, 24]],
    ['searchSeries', [{}]],
    ['chooseCoverTones', [['red']]],
    ['chooseCoverTones', ['#1F4260']],
    ['createCopy', [{ ...REQUEST, authors: [1] }]],
    ['createCopy', [{ ...REQUEST, type: 'OTHER' }]],
    ['createCopy', [null]],
    ['createWish', [{ title: 'Duna', authors: [], desiredEdition: 'SIGNED' }]],
    ['listWishes', [{ page: 0, query: '', status: 'LOST', sort: 'NEWEST', size: 10 }]],
    ['acquireWish', [1, null]],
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

  it('passes on a loan with only the known fields', async () => {
    const backend = fakeBackend()
    const loan = { recipient: 'Ana', lentOn: '2026-12-01', dueOn: null, note: null }

    await createHandlers(backend).lendCopy(7, { ...loan, extra: 'x' })
    const refused = await createHandlers(backend).listLoans({
      page: 0,
      query: '',
      status: 'LATE',
      size: 10,
    })

    expect(backend.lendCopy).toHaveBeenCalledWith(7, loan)
    expect(refused).toMatchObject({ ok: false })
    expect(backend.listLoans).not.toHaveBeenCalled()
  })

  it('only changes collections with valid values', async () => {
    const backend = fakeBackend()
    const handlers = createHandlers(backend)

    await handlers.createCollection({ name: 'Terror', description: null, extra: 'x' })
    await handlers.listCopies(0, '', { sort: 'SHELF', size: 24, collectionId: 3, extra: 'x' })
    const refused = await handlers.addToCollection(3, [1, '2'])

    expect(backend.createCollection).toHaveBeenCalledWith({ name: 'Terror', description: null })
    expect(backend.listCopies).toHaveBeenCalledWith(0, '', {
      sort: 'SHELF',
      size: 24,
      collectionId: 3,
    })
    expect(refused).toMatchObject({ ok: false })
    expect(backend.addToCollection).not.toHaveBeenCalled()
  })

  it('only changes shelves with valid values', async () => {
    const backend = fakeBackend()
    const handlers = createHandlers(backend)

    await handlers.createShelf({ name: 'Sala', extra: 'x' })
    await handlers.listCopies(0, '', { sort: 'SHELF', size: 24, unplaced: true })
    await handlers.placeInShelf(2, 5, [7, 8])
    const refused = await handlers.placeInShelf(2, 5, [7, '8'])
    const noName = await handlers.updateShelf(2, { name: 3 })

    expect(backend.createShelf).toHaveBeenCalledWith({ name: 'Sala' })
    expect(backend.listCopies).toHaveBeenCalledWith(0, '', {
      sort: 'SHELF',
      size: 24,
      unplaced: true,
    })
    expect(backend.placeInShelf).toHaveBeenCalledTimes(1)
    expect(backend.placeInShelf).toHaveBeenCalledWith(2, 5, [7, 8])
    expect(refused).toMatchObject({ ok: false })
    expect(noName).toMatchObject({ ok: false })
    expect(backend.updateShelf).not.toHaveBeenCalled()
  })

  it('only arranges a shelf with a well formed layout', async () => {
    const backend = fakeBackend()
    const handlers = createHandlers(backend)

    await handlers.arrangeShelf(2, {
      rows: [{ rowId: 5, copyIds: [7], pileStarts: [7], extra: 'x' }],
    })
    const refused = await handlers.arrangeShelf(2, {
      rows: [{ rowId: 5, copyIds: ['7'], pileStarts: [] }],
    })
    const noRows = await handlers.arrangeShelf(2, {})

    expect(backend.arrangeShelf).toHaveBeenCalledExactlyOnceWith(2, {
      rows: [{ rowId: 5, copyIds: [7], pileStarts: [7] }],
    })
    expect(refused).toMatchObject({ ok: false })
    expect(noRows).toMatchObject({ ok: false })
  })

  it('only suggests values of the known fields', async () => {
    const backend = fakeBackend()

    await createHandlers(backend).suggestValues('PUBLISHER', 'pan')
    const refused = await createHandlers(backend).suggestValues('ISBN', '')

    expect(backend.suggestValues).toHaveBeenCalledExactlyOnceWith('PUBLISHER', 'pan')
    expect(refused).toMatchObject({ ok: false })
  })
})

describe('covers sent by the window', () => {
  it('passes on only the type and the content of an image', async () => {
    const backend = fakeBackend()

    await createHandlers(backend).saveCover(7, {
      contentType: 'image/png',
      data: 'YWJj',
      source: 'x',
    })

    expect(backend.saveCover).toHaveBeenCalledWith(7, { contentType: 'image/png', data: 'YWJj' })
  })

  it.each([
    { contentType: 'image/svg+xml', data: 'YWJj' },
    { contentType: 'image/png', data: 'not base64!' },
    { contentType: 'image/png', data: 'A'.repeat(7_000_004) },
  ])('refuses what is not an accepted image', async (image) => {
    const backend = fakeBackend()

    const reply = await createHandlers(backend).saveCover(7, image)

    expect(reply).toMatchObject({ ok: false, error: { message: 'Pedido inválido.' } })
    expect(backend.saveCover).not.toHaveBeenCalled()
  })
})
