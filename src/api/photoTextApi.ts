import type { PhotoPixels, RecognizedLine } from '@/types/photoText'

import { ApiError } from './ApiError'

/** The text of a photo, read by the desktop application, which holds the models for it. */
export async function readPhotoText(photo: PhotoPixels): Promise<RecognizedLine[]> {
  if (!window.biblioteca) {
    throw new ApiError('A leitura do texto das fotos só funciona no aplicativo instalado.')
  }
  const reply = await window.biblioteca.readPhotoText(photo)
  if (reply.ok) {
    return reply.data
  }
  const { message, fields, isUnavailable } = reply.error
  throw new ApiError(message, fields, isUnavailable)
}
