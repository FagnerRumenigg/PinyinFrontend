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
