import { ApiError } from '@/api/ApiError'
import type { Reply } from '@/types/desktop'
import type { PhotoPixels, RecognizedLine } from '@/types/photoText'

import { photoPixels } from './validation'

const UNREADABLE = 'Não foi possível ler o texto da foto.'

/** Answers the window's request to read a photo, whatever happens inside the reader. */
export function createPhotoTextHandler(reader: {
  read(photo: PhotoPixels): Promise<RecognizedLine[]>
}) {
  return async (photo: unknown): Promise<Reply<RecognizedLine[]>> => {
    try {
      return { ok: true, data: await reader.read(photoPixels(photo)) }
    } catch (error) {
      // What went wrong inside is not for the window to see, only what the person may be told
      const message = error instanceof ApiError ? error.message : UNREADABLE
      return { ok: false, error: { message, fields: [], isUnavailable: false } }
    }
  }
}
