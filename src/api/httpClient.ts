import type { ErrorResponse } from '@/types/apiError'

import { ApiError } from './ApiError'

const BASE_PATH = '/api'
const UNAVAILABLE = 'Não foi possível falar com o serviço local.'

export async function getJson<T>(path: string): Promise<T> {
  const response = await send(path)
  if (!response.ok) {
    throw await toApiError(response)
  }
  return (await response.json()) as T
}

async function send(path: string): Promise<Response> {
  try {
    return await fetch(BASE_PATH + path)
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
