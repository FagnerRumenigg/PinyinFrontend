import type { ErrorResponse } from '@/types/apiError'

import { ApiError } from './ApiError'

const BASE_PATH = '/api'
const UNAVAILABLE = 'Não foi possível falar com o serviço local.'

export function getJson<T>(path: string, options: { timeoutMs?: number } = {}): Promise<T> {
  const signal = options.timeoutMs ? AbortSignal.timeout(options.timeoutMs) : undefined
  return requestJson<T>(path, { method: 'GET', ...(signal && { signal }) })
}

export function postJson<T>(path: string, body: unknown): Promise<T> {
  return sendJson<T>('POST', path, body)
}

export function putJson<T>(path: string, body: unknown): Promise<T> {
  return sendJson<T>('PUT', path, body)
}

function sendJson<T>(method: string, path: string, body: unknown): Promise<T> {
  return requestJson<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

async function requestJson<T>(path: string, init: RequestInit): Promise<T> {
  const response = await send(path, init)
  if (!response.ok) {
    throw await toApiError(response)
  }
  return (await response.json()) as T
}

async function send(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(BASE_PATH + path, init)
  } catch {
    throw unavailable()
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as ErrorResponse
    return body.message ? new ApiError(body.message, body.fields) : unavailable()
  } catch {
    // The body is not JSON when the back-end is down and the proxy answers instead
    return unavailable()
  }
}

function unavailable(): ApiError {
  return new ApiError(UNAVAILABLE, [], true)
}
