import { describe, expect, it, vi } from 'vitest'

import { createHttpBackend } from '../httpBackend'
import type { HttpClient } from '../httpClient'

function httpThatAnswers() {
  const getJson = vi.fn<HttpClient['getJson']>(async () => ({}) as never)
  return { http: { getJson } as unknown as HttpClient, getJson }
}

describe('check of the service', () => {
  it('gives up soon where the back-end is already running', async () => {
    const { http, getJson } = httpThatAnswers()

    await createHttpBackend(http).checkService()

    expect(getJson).toHaveBeenCalledWith('/copies?page=0&size=1', { timeoutMs: 10_000 })
  })

  it('waits longer where the back-end still has to start', async () => {
    const { http, getJson } = httpThatAnswers()

    await createHttpBackend(http, 70_000).checkService()

    expect(getJson).toHaveBeenCalledWith('/copies?page=0&size=1', { timeoutMs: 70_000 })
  })
})

describe('appearance', () => {
  const kept = { look: 'lavender' } as never

  it('reads and replaces the look through /appearance', async () => {
    const getJson = vi.fn(async () => kept)
    const putJson = vi.fn(async () => kept)
    const backend = createHttpBackend({ getJson, putJson } as unknown as HttpClient)

    await backend.getAppearance()
    await backend.saveAppearance(kept)

    expect(getJson).toHaveBeenCalledWith('/appearance')
    expect(putJson).toHaveBeenCalledWith('/appearance', kept)
  })

  it('restores the standard look and reads it back', async () => {
    const deleteRequest = vi.fn(async () => undefined)
    const getJson = vi.fn(async () => kept)
    const backend = createHttpBackend({ getJson, delete: deleteRequest } as unknown as HttpClient)

    expect(await backend.restoreAppearance()).toBe(kept)

    expect(deleteRequest).toHaveBeenCalledWith('/appearance')
  })
})
