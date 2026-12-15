import type { BookPhotoReading, CoverImage } from '@/types/catalog'

import { backend } from './activeBackend'

export function readBookPhoto(photo: CoverImage): Promise<BookPhotoReading> {
  return backend.readBookPhoto(photo)
}
