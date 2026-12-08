import type { ErrorResponse } from '@/types/apiError'

import { ApiError } from './ApiError'

const BASE_PATH = '/api'
const UNAVAILABLE = 'Não foi possível falar com o serviço local.'

export function getJson<T>(path: string): Promise<T> {
  return requestJson<T>(path, { method: 'GET' })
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
    throw new ApiError(UNAVAILABLE)
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as ErrorResponse
    return new ApiError(body.message ?? UNAVAILABLE, body.fields)
  } catch {
    // The body is not JSON when the back-end is down and the proxy answers instead
    return new ApiError(UNAVAILABLE)
  }
}
