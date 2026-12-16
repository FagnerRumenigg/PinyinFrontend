import type { BookPhotoReading, BookReadingFields, CoverImage } from '@/types/catalog'

import { backend } from './activeBackend'

export function readBookPhoto(photo: CoverImage): Promise<BookPhotoReading> {
  return backend.readBookPhoto(photo)
}

export function lookUpReading(reading: BookReadingFields): Promise<BookPhotoReading> {
  return backend.lookUpReading(reading)
}
