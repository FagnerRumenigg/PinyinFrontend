import type { ErrorResponse } from '@/types/apiError'

import { ApiError } from './ApiError'

const UNAVAILABLE = 'Não foi possível falar com o serviço local.'

export interface HttpClient {
  getJson<T>(path: string, options?: { timeoutMs?: number }): Promise<T>
  postJson<T>(path: string, body: unknown): Promise<T>
  putJson<T>(path: string, body: unknown): Promise<T>
  /** For an order that answers without a body. */
  post(path: string): Promise<void>
  /** To change something that answers without a body. */
  put(path: string, body: unknown): Promise<void>
  /** For files, which cross in Base64. */
  getFile(path: string): Promise<{ contentType: string; data: string }>
  putFile(path: string, contentType: string, data: string): Promise<void>
  /** For a file that is read and answered with JSON. */
  postFile<T>(path: string, contentType: string, data: string): Promise<T>
  /** For what answers without a body. */
  delete(path: string): Promise<void>
}

export function createHttpClient(baseUrl: string, headers?: Record<string, string>): HttpClient {
  async function requestJson<T>(path: string, init: RequestInit): Promise<T> {
    const response = await request(path, init)
    return (await response.json()) as T
  }

  async function request(path: string, init: RequestInit): Promise<Response> {
    const response = await send(path, init)
    if (!response.ok) {
      throw await toApiError(response)
    }
    return response
  }

  async function send(path: string, init: RequestInit): Promise<Response> {
    const allHeaders = { ...headers, ...(init.headers as Record<string, string> | undefined) }
    try {
      return await fetch(baseUrl + path, {
        ...init,
        ...(Object.keys(allHeaders).length > 0 && { headers: allHeaders }),
      })
    } catch {
      throw unavailable()
    }
  }

  function sendJson<T>(method: string, path: string, body: unknown): Promise<T> {
    return requestJson<T>(path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  }

  return {
    getJson<T>(path: string, options: { timeoutMs?: number } = {}) {
      const signal = options.timeoutMs ? AbortSignal.timeout(options.timeoutMs) : undefined
      return requestJson<T>(path, { method: 'GET', ...(signal && { signal }) })
    },
    postJson: <T>(path: string, body: unknown) => sendJson<T>('POST', path, body),
    putJson: <T>(path: string, body: unknown) => sendJson<T>('PUT', path, body),
    async put(path: string, body: unknown) {
      await request(path, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
    },
    async post(path) {
      await request(path, { method: 'POST' })
    },
    async getFile(path) {
      const response = await request(path, { method: 'GET' })
      return {
        contentType: response.headers.get('Content-Type') ?? '',
        data: toBase64(new Uint8Array(await response.arrayBuffer())),
      }
    },
    async putFile(path, contentType, data) {
      await request(path, {
        method: 'PUT',
        headers: { 'Content-Type': contentType },
        body: fromBase64(data),
      })
    },
    postFile: <T>(path: string, contentType: string, data: string) =>
      requestJson<T>(path, {
        method: 'POST',
        headers: { 'Content-Type': contentType },
        body: fromBase64(data),
      }),
    async delete(path) {
      await request(path, { method: 'DELETE' })
    },
  }
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary)
}

function fromBase64(data: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(data), (character) => character.charCodeAt(0))
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as ErrorResponse
    return body.message
      ? new ApiError(body.message, body.fields, false, response.status)
      : unavailable()
  } catch {
    // The body is not JSON when the back-end is down and the proxy answers instead
    return unavailable()
  }
}

function unavailable(): ApiError {
  return new ApiError(UNAVAILABLE, [], true)
}
